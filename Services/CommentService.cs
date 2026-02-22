using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.SignalR;
using Microproject.Data;
using Microproject.DTO;
using Microproject.Entities;
using Microproject.Realtime;

namespace Microproject.Services;

public class CommentService : ICommentService
{
    private readonly AppDbContext _db;
    private readonly IHubContext<WallHub> _hub;
    private readonly INotificationService _notifications;

    public CommentService(
        AppDbContext db,
        IHubContext<WallHub> hub,
        INotificationService notifications)
    {
        _db = db;
        _hub = hub;
        _notifications = notifications;
    }

    // ----------------- helpers -----------------

    private static CommentDto MapToDto(
        Comment c,
        string authorName,
        string? authorAvatarUrl)
        => new CommentDto(
            Id: c.Id,
            PostId: c.PostId,
            ParentCommentId: c.ParentCommentId,
            Content: c.Content,
            AuthorId: c.AuthorId,
            AuthorName: authorName,
            AuthorAvatarUrl: authorAvatarUrl,
            CreatedAt: c.CreatedAt,
            Replies: new List<CommentDto>() // flat list for now
        );

    // ----------------- interface impl -----------------

    public async Task<CommentDto> CreateAsync(
        CommentCreateDto dto,
        Guid currentUserId,
        CancellationToken ct = default)
    {
        // make sure post exists & load author id for notifications
        var post = await _db.Posts
            .AsNoTracking()
            .Where(p => p.Id == dto.PostId)
            .Select(p => new { p.Id, p.AuthorId, p.Title })
            .FirstOrDefaultAsync(ct);

        if (post is null)
            throw new InvalidOperationException("Post not found.");

        // create comment
        var entity = new Comment
        {
            Id = Guid.NewGuid(),
            PostId = dto.PostId,
            ParentCommentId = dto.ParentCommentId,
            AuthorId = currentUserId,
            Content = dto.Content.Trim(),
            CreatedAt = DateTimeOffset.UtcNow
        };

        _db.Comments.Add(entity);
        await _db.SaveChangesAsync(ct);

        // load author (for dto + notifications text)
        var author = await _db.Users
            .AsNoTracking()
            .Where(u => u.Id == currentUserId)
            .Select(u => new { u.DisplayName, u.ProfilePictureUrl })
            .FirstAsync(ct);

        // SignalR: update the post thread in real time (only those in this room)
        await _hub.Clients.Group($"post:{entity.PostId}")
            .SendAsync("CommentCreated", new
            {
                id = entity.Id,
                postId = entity.PostId,
                parentCommentId = entity.ParentCommentId,
                content = entity.Content,
                authorId = entity.AuthorId,
                authorName = author.DisplayName,
                authorAvatarUrl = author.ProfilePictureUrl,
                createdAt = entity.CreatedAt
            }, ct);

        // 🔔 Bell notifications (these do NOT require JoinPost)
        // 1) notify post author (if commenter isn't the author)
        if (post.AuthorId != currentUserId)
        {
            await _notifications.CreateAsync(
                userId: post.AuthorId,
                type: NotificationType.CommentCreated, // make sure enum has this
                postId: entity.PostId,
                commentId: entity.Id,
                title: "New comment",
                message: $"{author.DisplayName} commented: {entity.Content}",
                ct: ct
            );
        }

        // 2) if this is a reply, notify parent comment's author (and avoid dup to post author or self)
        if (entity.ParentCommentId is Guid parentId)
        {
            var parentAuthorId = await _db.Comments
                .AsNoTracking()
                .Where(x => x.Id == parentId)
                .Select(x => x.AuthorId)
                .FirstOrDefaultAsync(ct);

            if (parentAuthorId != Guid.Empty &&
                parentAuthorId != currentUserId &&
                parentAuthorId != post.AuthorId)
            {
                await _notifications.CreateAsync(
                    userId: parentAuthorId,
                    type: NotificationType.ReplyCreated, // make sure enum has this
                    postId: entity.PostId,
                    commentId: entity.Id,
                    title: "New reply",
                    message: $"{author.DisplayName} replied: {entity.Content}",
                    ct: ct
                );
            }
        }

        return MapToDto(entity, author.DisplayName, author.ProfilePictureUrl);
    }

    public async Task<List<CommentDto>> GetByPostAsync(
        Guid postId,
        CancellationToken ct = default)
    {
        // flat list (Replies empty). Frontend can thread by ParentCommentId.
        var list = await _db.Comments
            .AsNoTracking()
            .Where(c => c.PostId == postId)
            .OrderBy(c => c.CreatedAt)
            .Join(_db.Users.AsNoTracking(),
                  c => c.AuthorId,
                  u => u.Id,
                  (c, u) => MapToDto(c, u.DisplayName, u.ProfilePictureUrl))
            .ToListAsync(ct);

        return list;
    }

    public async Task<bool> DeleteAsync(
        Guid id,
        Guid currentUserId,
        bool isElevated,
        CancellationToken ct = default)
    {
        // Only author or elevated (Manager/Admin) can delete
        var canDelete = await _db.Comments
            .AsNoTracking()
            .Where(c => c.Id == id)
            .Select(c => new { c.Id, c.AuthorId, c.PostId })
            .FirstOrDefaultAsync(ct);

        if (canDelete is null) return false;
        if (canDelete.AuthorId != currentUserId && !isElevated)
            throw new UnauthorizedAccessException();

        _db.Comments.Remove(new Comment { Id = id });
        await _db.SaveChangesAsync(ct);

        // notify the thread that a comment disappeared (optional)
        await _hub.Clients.Group($"post:{canDelete.PostId}")
            .SendAsync("CommentDeleted", new { id }, ct);

        return true;
    }
}