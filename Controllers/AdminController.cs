using System.Net;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microproject.Data;
using Microproject.Entities;
using Microproject.Services;

namespace Microproject.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly UserManager<AppUser> _users;
    private readonly IEmailService _email;
    private readonly IPostService _posts;
    private readonly AppDbContext _db;

    public AdminController(
        UserManager<AppUser> users,
        IEmailService email,
        IPostService posts,
        AppDbContext db)
    {
        _users = users;
        _email = email;
        _posts = posts;
        _db = db;
    }

    // -------------------------------------------------------
    // Helpers
    // -------------------------------------------------------
    private Guid CurrentUserId()
    {
        var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
        return Guid.Parse(sub!);
    }

    // -------------------------------------------------------
    // Users: Change Role (promote/demote) + email notify
    // -------------------------------------------------------
    /// <summary>
    /// Promote/demote a user to "Manager" or "User". Sends an email notification to the user.
    /// </summary>
    [HttpPost("users/{id:guid}/role")]
    public async Task<IActionResult> ChangeRole(Guid id, [FromBody] ChangeRoleBody body, CancellationToken ct)
    {
        var target = await _users.FindByIdAsync(id.ToString());
        if (target is null) return NotFound(new { message = "User not found." });

        var newRole = (body.Role ?? "").Trim();
        if (!new[] { "User", "Manager" }.Contains(newRole, StringComparer.OrdinalIgnoreCase))
            return BadRequest(new { message = "Role must be 'User' or 'Manager'." });

        // Remove current roles then add chosen one
        var current = await _users.GetRolesAsync(target);
        if (current.Count > 0)
            await _users.RemoveFromRolesAsync(target, current);

        var normalized = newRole.Equals("Manager", StringComparison.OrdinalIgnoreCase) ? "Manager" : "User";
        var addRes = await _users.AddToRoleAsync(target, normalized);
        if (!addRes.Succeeded) return BadRequest(addRes.Errors);

        // Best-effort email
        if (!string.IsNullOrEmpty(target.Email))
        {
            var html = $@"
<h2>Your role has changed</h2>
<p>Hi {WebUtility.HtmlEncode(target.DisplayName)},</p>
<p>Your CollabZ role is now: <b>{WebUtility.HtmlEncode(normalized)}</b>.</p>
{(string.IsNullOrWhiteSpace(body.Reason) ? "" : $"<p><b>Reason:</b> {WebUtility.HtmlEncode(body.Reason!)}</p>")}
<p>If you didn’t expect this change, please contact your administrator.</p>";
            try { await _email.SendAsync(target.Email!, "Your CollabZ role changed", html, ct); } catch { }
        }

        return Ok(new { target.Id, target.Email, target.DisplayName, role = normalized });
    }

    // -------------------------------------------------------
    // Users: List/Search (for Admin UI)
    // -------------------------------------------------------
    /// <summary>
    /// Paginated list of users with roles. Optional filters: search(by name/email), role(User/Manager/Admin), isActive.
    /// </summary>
    [HttpGet("users")]
    public async Task<IActionResult> GetUsers(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] string? search = null,
        [FromQuery] string? role = null,          // "User" | "Manager" | "Admin"
        [FromQuery] bool? isActive = null,
        CancellationToken ct = default)
    {
        if (page < 1) page = 1;
        if (pageSize < 1 || pageSize > 100) pageSize = 10;

        // Base query
        var q = _users.Users.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim();
            q = q.Where(u =>
                (u.DisplayName != null && u.DisplayName.Contains(s)) ||
                (u.Email != null && u.Email.Contains(s)));
        }

        if (isActive is not null)
            q = q.Where(u => u.IsActive == isActive.Value);

        // We need roles, but roles aren't directly on the entity.
        // Strategy: page first, then fetch roles per user (MVP-friendly).
        var total = await q.CountAsync(ct);

        var pageUsers = await q
            .OrderBy(u => u.DisplayName)
            .ThenBy(u => u.Email)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        // Fetch roles for each user
        var results = new List<UserListItem>();
        foreach (var u in pageUsers)
        {
            var roles = await _users.GetRolesAsync(u);
            // Optional role filter (apply AFTER fetching roles)
            if (!string.IsNullOrWhiteSpace(role) &&
                !roles.Contains(role, StringComparer.OrdinalIgnoreCase))
            {
                continue; // skip users that don't match requested role
            }

            results.Add(new UserListItem
            {
                Id = u.Id,
                DisplayName = u.DisplayName,
                Email = u.Email!,
                Roles = roles.ToArray(),
                IsActive = u.IsActive,
                DepartmentId = u.DepartmentId,
                ProfilePictureUrl = u.ProfilePictureUrl
            });
        }

        // If a role filter was applied post-page, total may not reflect filtered size.
        // For MVP, return the "visible" count on this page and keep original total for overall size.
        return Ok(new
        {
            page,
            pageSize,
            total,
            items = results
        });
    }

    /// <summary>
    /// Single user (with roles) by id.
    /// </summary>
    [HttpGet("users/{id:guid}")]
    public async Task<IActionResult> GetUser(Guid id, CancellationToken ct)
    {
        var u = await _users.FindByIdAsync(id.ToString());
        if (u is null) return NotFound();

        var roles = await _users.GetRolesAsync(u);
        return Ok(new UserListItem
        {
            Id = u.Id,
            DisplayName = u.DisplayName,
            Email = u.Email!,
            Roles = roles.ToArray(),
            IsActive = u.IsActive,
            DepartmentId = u.DepartmentId,
            ProfilePictureUrl = u.ProfilePictureUrl
        });
    }

    // -------------------------------------------------------
    // Posts: Pending Queue (list + count + detail)
    // -------------------------------------------------------
    /// <summary>
    /// Count of posts with Status = Pending (for UI badge).
    /// </summary>
    [HttpGet("posts/pending/count")]
    public async Task<IActionResult> GetPendingCount(CancellationToken ct)
    {
        var count = await _db.Posts.AsNoTracking().CountAsync(p => p.Status == PostStatus.Pending, ct);
        return Ok(new { count });
    }

    /// <summary>
    /// Returns a paginated list of posts with Status = Pending.
    /// Optional filters: departmentId, authorId, search (in title/content).
    /// </summary>
    [HttpGet("posts/pending")]
    public async Task<IActionResult> GetPendingPosts(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] Guid? departmentId = null,
        [FromQuery] Guid? authorId = null,
        [FromQuery] string? search = null,
        CancellationToken ct = default)
    {
        if (page < 1) page = 1;
        if (pageSize < 1 || pageSize > 100) pageSize = 10;

        var q = _db.Posts
            .AsNoTracking()
            .Include(p => p.Author)
            .Include(p => p.Media)
            .Where(p => p.Status == PostStatus.Pending);

        if (departmentId is not null)
            q = q.Where(p => p.DepartmentId == departmentId);

        if (authorId is not null)
            q = q.Where(p => p.AuthorId == authorId);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim();
            q = q.Where(p => p.Title.Contains(s) || p.Content.Contains(s));
        }

        var total = await q.CountAsync(ct);

        var items = await q
            .OrderByDescending(p => p.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new
            {
                id = p.Id,
                title = p.Title,
                excerpt = p.Content.Length > 180 ? p.Content.Substring(0, 180) + "…" : p.Content,
                authorId = p.AuthorId,
                authorName = p.Author != null ? p.Author.DisplayName : "(unknown)",
                authorEmail = p.Author != null ? p.Author.Email : null,
                authorAvatarUrl = p.Author != null ? p.Author.ProfilePictureUrl : null,
                departmentId = p.DepartmentId,
                status = p.Status.ToString(),  // Pending
                isPinned = p.IsPinned,
                isArchived = p.IsArchived,
                createdAt = p.CreatedAt,
                updatedAt = p.UpdatedAt,
                moderationNote = p.ModerationNote,
                media = p.Media.Select(m => new { m.Url, m.Caption }).ToList()
            })
            .ToListAsync(ct);

        return Ok(new { page, pageSize, total, items });
    }

    /// <summary>
    /// Returns a single post (any status) with author + media, for Admin detail view.
    /// </summary>
    [HttpGet("posts/{id:guid}")]
    public async Task<IActionResult> GetPostForAdmin(Guid id, CancellationToken ct)
    {
        var p = await _db.Posts
            .AsNoTracking()
            .Include(x => x.Author)
            .Include(x => x.Media)
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (p is null) return NotFound();

        return Ok(new
        {
            id = p.Id,
            title = p.Title,
            content = p.Content,
            authorId = p.AuthorId,
            authorName = p.Author?.DisplayName,
            authorEmail = p.Author?.Email,
            authorAvatarUrl = p.Author?.ProfilePictureUrl,
            departmentId = p.DepartmentId,
            status = p.Status.ToString(),
            isPinned = p.IsPinned,
            isArchived = p.IsArchived,
            createdAt = p.CreatedAt,
            updatedAt = p.UpdatedAt,
            moderationNote = p.ModerationNote,
            media = p.Media.Select(m => new { m.Url, m.Caption }).ToList()
        });
    }

    // -------------------------------------------------------
    // Posts: Approve / Reject / Delete (Admin)
    // -------------------------------------------------------
    /// <summary>
    /// Approves a pending post. Authors may be notified via email by the service layer.
    /// </summary>
    [HttpPost("posts/{id:guid}/approve")]
    public async Task<IActionResult> ApprovePost(Guid id, CancellationToken ct)
    {
        var ok = await _posts.ApproveAsync(id, CurrentUserId(), ct);
        return ok ? Ok(new { approved = true }) : NotFound();
    }

    /// <summary>
    /// Rejects a pending post with an optional reason. Authors may be notified via email by the service layer.
    /// </summary>
    [HttpPost("posts/{id:guid}/reject")]
    public async Task<IActionResult> RejectPost(Guid id, [FromBody] ModerationBody body, CancellationToken ct)
    {
        var ok = await _posts.RejectAsync(id, CurrentUserId(), body.Reason, ct);
        return ok ? Ok(new { rejected = true }) : NotFound();
    }

    /// <summary>
    /// Permanently deletes a post and its related data (admin override).
    /// </summary>
    [HttpDelete("posts/{id:guid}")]
    public async Task<IActionResult> DeletePost(Guid id, CancellationToken ct)
    {
        var ok = await _posts.DeleteAsync(id, CurrentUserId(), isElevated: true, ct);
        return ok ? NoContent() : NotFound();
    }

    // -------------------------------------------------------
    // Local request/response models
    // -------------------------------------------------------
    public class ChangeRoleBody
    {
        /// <summary>"User" or "Manager"</summary>
        public string Role { get; set; } = default!;
        /// <summary>Optional reason to include in the email</summary>
        public string? Reason { get; set; }
    }

    public class ModerationBody
    {
        /// <summary>Optional rejection reason</summary>
        public string? Reason { get; set; }
    }

    public class UserListItem
    {
        public Guid Id { get; set; }
        public string DisplayName { get; set; } = default!;
        public string Email { get; set; } = default!;
        public string[] Roles { get; set; } = Array.Empty<string>();
        public bool IsActive { get; set; }
        public Guid? DepartmentId { get; set; }
        public string? ProfilePictureUrl { get; set; }
    }
}