using System.IO;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.SignalR;
using Microproject.Data;
using Microproject.DTO;
using Microproject.Entities;
using Microproject.Realtime;

namespace Microproject.Services
{
    public class PostService : IPostService
    {
        private readonly AppDbContext _db;
        private readonly IHubContext<WallHub> _hub;
        private readonly IEmailService _email;
        private readonly INotificationService _notifications;

        public PostService(AppDbContext db, IHubContext<WallHub> hub, IEmailService email, INotificationService notifications)
        {
            _db = db;
            _hub = hub;
            _email = email;
            _notifications = notifications;
        }

        // ---------- helpers ----------

        private static PostVisibility ParseVisibility(object? v, PostVisibility @default = PostVisibility.Public)
        {
            if (v is null) return @default;
            if (v is PostVisibility ve) return ve;
            if (v is string s && Enum.TryParse<PostVisibility>(s, true, out var parsed)) return parsed;
            return @default;
        }

        private static string GuessContentType(string? url)
        {
            var ext = Path.GetExtension(url ?? string.Empty).ToLowerInvariant();
            return ext switch
            {
                ".png"  => "image/png",
                ".jpg"  => "image/jpeg",
                ".jpeg" => "image/jpeg",
                ".gif"  => "image/gif",
                ".webp" => "image/webp",
                ".bmp"  => "image/bmp",
                ".svg"  => "image/svg+xml",
                ".mp4"  => "video/mp4",
                ".mov"  => "video/quicktime",
                ".webm" => "video/webm",
                _       => "application/octet-stream"
            };
        }

        private static MediaType GuessMediaType(string? url)
        {
            var contentType = GuessContentType(url);
            return contentType.StartsWith("video") ? MediaType.Video : MediaType.Image;
        }

        private async Task BroadcastAsync(Post p, string type, CancellationToken ct)
        {
            // ensure author for payload
            if (p.Author is null)
                p = await _db.Posts.Include(x => x.Author).FirstAsync(x => x.Id == p.Id, ct);

            var payload = new
            {
                Type = type,
                PostId = p.Id,
                Title = p.Title,
                AuthorId = p.AuthorId,
                AuthorName = p.Author?.DisplayName ?? "(unknown)",
                AuthorAvatarUrl = p.Author?.ProfilePictureUrl,
                IsPinned = p.IsPinned,
                Status = p.Status.ToString(),
                Visibility = p.Visibility.ToString(),
                DepartmentId = p.DepartmentId,
                At = DateTimeOffset.UtcNow
            };

            if (type is "PostPinned" or "PostUnpinned")
            {
                await _hub.Clients.All.SendAsync("PostEvent", payload, ct);
                return;
            }

            if (p.Visibility == PostVisibility.Department && p.DepartmentId is not null)
                await _hub.Clients.Group($"dept:{p.DepartmentId}").SendAsync("PostEvent", payload, ct);
            else
                await _hub.Clients.All.SendAsync("PostEvent", payload, ct);
        }

        private static PostDto Map(Post p)
        {
            return new PostDto(
                Id: p.Id,
                Title: p.Title,
                Content: p.Content,
                AuthorName: p.Author?.DisplayName ?? "(unknown)",
                AuthorId: p.AuthorId,
                AuthorAvatarUrl: p.Author?.ProfilePictureUrl,
                Status: p.Status.ToString(),
                IsPinned: p.IsPinned,
                IsArchived: p.IsArchived,
                Visibility: p.Visibility.ToString(),
                DepartmentId: p.DepartmentId,
                CreatedAt: p.CreatedAt,
                UpdatedAt: p.UpdatedAt,
                Media: p.Media?.Select(m => new MediaItemDto(
                    m.Url,
                    m.Caption,
                    m.Type.ToString().ToLower(),
                    m.ContentType
                )).ToList() ?? new List<MediaItemDto>()
            );
        }

        // ---------- IPostService ----------

        public async Task<PostDto> CreateAsync(Guid authorId, PostCreateDto dto, CancellationToken ct = default)
        {
            var author = await _db.Users.FirstAsync(u => u.Id == authorId, ct);

            var visibility = ParseVisibility(dto.Visibility, PostVisibility.Public);
            Guid? departmentId = dto.DepartmentId;

            if (visibility == PostVisibility.Department && departmentId is null)
                departmentId = author.DepartmentId;

            var entity = new Post
            {
                Id = Guid.NewGuid(),
                Title = dto.Title.Trim(),
                Content = dto.Content.Trim(),
                AuthorId = authorId,
                CreatedAt = DateTimeOffset.UtcNow,
                UpdatedAt = null,
                Visibility = visibility,
                DepartmentId = departmentId,
                Status = PostStatus.Pending,
                IsArchived = false,
                IsPinned = false,
                Media = dto.Media?.Select(m => new PostMedia
                {
                    Id = Guid.NewGuid(),
                    Url = m.Url,
                    Caption = m.Caption,
                    ContentType = GuessContentType(m.Url),
                    Type = GuessMediaType(m.Url)
                }).ToList()
            };

            _db.Posts.Add(entity);
            await _db.SaveChangesAsync(ct);

            await BroadcastAsync(entity, "PostCreated", ct);

            var created = await _db.Posts
                .AsNoTracking()
                .Include(p => p.Author)
                .Include(p => p.Media)
                .FirstAsync(p => p.Id == entity.Id, ct);

            return Map(created);
        }

        public async Task<PostDto?> GetAsync(Guid id, Guid currentUserId, CancellationToken ct = default)
        {
            var p = await _db.Posts
                .AsNoTracking()
                .Include(x => x.Author)
                .Include(x => x.Media)
                .FirstOrDefaultAsync(x => x.Id == id, ct);

            if (p is null) return null;
            return Map(p);
        }

        public async Task<(IEnumerable<PostDto> items, int total)> QueryAsync(
            Guid currentUserId,
            Guid? departmentId,
            string? q,
            int page,
            int pageSize,
            CancellationToken ct = default)
        {
            var query = _db.Posts
                .AsNoTracking()
                .Include(p => p.Author)
                .Include(p => p.Media)
                .AsQueryable();

            query = query.Where(p =>
                !p.IsArchived && (
                    p.Status == PostStatus.Approved ||
                    (p.Visibility == PostVisibility.Private && p.AuthorId == currentUserId) ||
                    (p.Visibility == PostVisibility.Department && departmentId != null && p.DepartmentId == departmentId)
                )
            );

            if (!string.IsNullOrWhiteSpace(q))
            {
                var term = q.Trim();
                query = query.Where(p => p.Title.Contains(term) || p.Content.Contains(term));
            }

            query = query.OrderByDescending(p => p.IsPinned)
                         .ThenByDescending(p => p.CreatedAt);

            var total = await query.CountAsync(ct);
            var items = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);

            return (items.Select(Map).ToList(), total);
        }

        // ✅ FIXED: UpdateAsync (no concurrency crash, safe media replace)
public async Task<PostDto?> UpdateAsync(
    Guid id,
    Guid currentUserId,
    PostUpdateDto dto,
    bool isElevated,
    CancellationToken ct = default)
{
    // Load minimal post + auth check
    var p = await _db.Posts
        .FirstOrDefaultAsync(x => x.Id == id, ct);

    if (p is null) return null;

    if (p.AuthorId != currentUserId && !isElevated)
        throw new UnauthorizedAccessException();

    bool changed = false;

    // ----- basic fields -----
    if (!string.IsNullOrWhiteSpace(dto.Title) && dto.Title.Trim() != p.Title)
    {
        p.Title = dto.Title.Trim();
        changed = true;
    }

    if (!string.IsNullOrWhiteSpace(dto.Content) && dto.Content.Trim() != p.Content)
    {
        p.Content = dto.Content.Trim();
        changed = true;
    }

    if (dto.Visibility is not null)
    {
        var newVis = ParseVisibility(dto.Visibility, p.Visibility);
        if (newVis != p.Visibility)
        {
            p.Visibility = newVis;
            changed = true;
        }
    }

    if (dto.DepartmentId is not null && dto.DepartmentId != p.DepartmentId)
    {
        p.DepartmentId = dto.DepartmentId;
        changed = true;
    }

    // ----- media handling (SAFE) -----
    // Instead of RemoveRange(p.Media) which can throw concurrency errors,
    // delete directly by PostId (no tracking), then insert new media.
    if (dto.Media is not null)
    {
        // 1) delete all existing media rows for this post (even if 0 rows, it's OK)
        await _db.Media
            .Where(m => m.PostId == p.Id)
            .ExecuteDeleteAsync(ct);

        // 2) insert new media rows (if any)
        var newMedia = dto.Media
            .Where(m => !string.IsNullOrWhiteSpace(m.Url))
            .Select(m => new PostMedia
            {
                Id = Guid.NewGuid(),
                PostId = p.Id,
                Url = m.Url,
                Caption = m.Caption,
                ContentType = GuessContentType(m.Url),
                Type = GuessMediaType(m.Url)
            })
            .ToList();

        if (newMedia.Count > 0)
            await _db.Media.AddRangeAsync(newMedia, ct);

        changed = true;
    }

    if (!changed)
    {
        // nothing to update, just return current snapshot
        var snap = await _db.Posts
            .AsNoTracking()
            .Include(x => x.Author)
            .Include(x => x.Media)
            .FirstAsync(x => x.Id == id, ct);

        return Map(snap);
    }

    // ----- save post changes -----
    p.UpdatedAt = DateTimeOffset.UtcNow;

    try
    {
        await _db.SaveChangesAsync(ct);
    }
    catch (DbUpdateConcurrencyException)
    {
        // If it truly doesn't exist anymore, return null
        var exists = await _db.Posts.AsNoTracking().AnyAsync(x => x.Id == id, ct);
        if (!exists) return null;

        // Otherwise: don't crash the app with a big stack trace
        throw new InvalidOperationException("This post was modified or removed. Please refresh and try again.");
    }

    // ----- broadcast + return -----
    await BroadcastAsync(p, "PostUpdated", ct);

    var updated = await _db.Posts
        .AsNoTracking()
        .Include(x => x.Author)
        .Include(x => x.Media)
        .FirstAsync(x => x.Id == id, ct);

    return Map(updated);
}

        public async Task<bool> DeleteAsync(Guid id, Guid currentUserId, bool isElevated, CancellationToken ct = default)
        {
            var found = await _db.Posts
                .Where(x => x.Id == id)
                .Select(x => new { x.Id, x.AuthorId })
                .FirstOrDefaultAsync(ct);

            if (found is null) return false;

            if (found.AuthorId != currentUserId && !isElevated)
                throw new UnauthorizedAccessException();

            var stub = new Post { Id = found.Id };
            _db.Posts.Remove(stub);
            await _db.SaveChangesAsync(ct);

            await _hub.Clients.All.SendAsync("PostEvent", new
            {
                Type = "PostDeleted",
                PostId = id,
                At = DateTimeOffset.UtcNow
            }, ct);

            return true;
        }

        // -------- Admin moderation --------
        public async Task<bool> ApproveAsync(Guid id, Guid adminId, CancellationToken ct = default)
        {
            var p = await _db.Posts.Include(x => x.Author).FirstOrDefaultAsync(x => x.Id == id, ct);
            if (p is null) return false;

            p.Status = PostStatus.Approved;
            p.ModerationNote = null;
            p.UpdatedAt = DateTimeOffset.UtcNow;
            await _db.SaveChangesAsync(ct);

            await _notifications.CreateAsync(
                p.AuthorId,
                NotificationType.PostApproved,
                p.Id,
                null,
                "Post reviewed",
                $"Your post \"{p.Title}\" was approved.",
                ct
            );

            if (!string.IsNullOrEmpty(p.Author?.Email))
            {
                try
                {
                    await _email.SendAsync(
                        p.Author!.Email!,
                        "Your post was approved 🎉",
                        $@"<h2>Good news!</h2>
                        <p>Your post <b>{System.Net.WebUtility.HtmlEncode(p.Title)}</b> was approved and is now visible to others.</p>",
                        ct
                    );
                }
                catch { }
            }

            await _hub.Clients.All.SendAsync("PostApproved", new { id = p.Id, title = p.Title }, ct);
            return true;
        }

        public async Task<bool> RejectAsync(Guid id, Guid adminId, string? reason, CancellationToken ct = default)
        {
            var p = await _db.Posts.Include(x => x.Author).FirstOrDefaultAsync(x => x.Id == id, ct);
            if (p is null) return false;

            p.Status = PostStatus.Rejected;
            p.ModerationNote = reason;
            p.UpdatedAt = DateTimeOffset.UtcNow;

            await _db.SaveChangesAsync(ct);

            await _hub.Clients.All.SendAsync("PostRejected", new
            {
                id = p.Id,
                title = p.Title,
                status = p.Status.ToString(),
                moderationNote = p.ModerationNote,
                updatedAt = p.UpdatedAt
            }, ct);

            await _notifications.CreateAsync(
                p.AuthorId,
                NotificationType.PostRejected,
                p.Id,
                null,
                "Post reviewed",
                $"Your post \"{p.Title}\" was rejected{(string.IsNullOrWhiteSpace(p.ModerationNote) ? "" : $": {p.ModerationNote}")}.",
                ct
            );

            if (!string.IsNullOrEmpty(p.Author?.Email))
            {
                try
                {
                    var safeTitle = System.Net.WebUtility.HtmlEncode(p.Title);
                    var safeReason = string.IsNullOrWhiteSpace(reason) ? "" :
                        $"<p><b>Reason:</b> {System.Net.WebUtility.HtmlEncode(reason)}</p>";

                    await _email.SendAsync(
                        p.Author!.Email!,
                        "Your post was not approved",
                        $@"<h2>Your post was not approved</h2>
                        <p><b>{safeTitle}</b> was rejected by a moderator.</p>
                        {safeReason}",
                        ct
                    );
                }
                catch { /* swallow for MVP */ }
            }

            return true;
        }

        // -------- Manager actions --------
        public async Task<bool> PinAsync(Guid id, Guid managerId, CancellationToken ct = default)
        {
            var p = await _db.Posts.Include(x => x.Author).FirstOrDefaultAsync(x => x.Id == id, ct);
            if (p is null) return false;

            p.IsPinned = true;
            p.UpdatedAt = DateTimeOffset.UtcNow;
            await _db.SaveChangesAsync(ct);

            await BroadcastAsync(p, "PostPinned", ct);
            return true;
        }

        public async Task<bool> UnpinAsync(Guid id, Guid managerId, CancellationToken ct = default)
        {
            var p = await _db.Posts.Include(x => x.Author).FirstOrDefaultAsync(x => x.Id == id, ct);
            if (p is null) return false;

            p.IsPinned = false;
            p.UpdatedAt = DateTimeOffset.UtcNow;
            await _db.SaveChangesAsync(ct);

            await BroadcastAsync(p, "PostUnpinned", ct);
            return true;
        }
    }
}