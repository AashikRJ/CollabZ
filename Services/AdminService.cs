using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microproject.Data;
using Microproject.Entities;
 
namespace Microproject.Services;
 
public class AdminService : IAdminService
{
    private readonly AppDbContext _db;
    private readonly UserManager<AppUser> _users;
    private readonly RoleManager<IdentityRole<Guid>> _roles;
 
    public AdminService(AppDbContext db, UserManager<AppUser> users, RoleManager<IdentityRole<Guid>> roles)
    {
        _db = db; _users = users; _roles = roles;
    }
 
    // --- Posts ---
    public async Task<bool> ApprovePostAsync(Guid postId, Guid adminId, CancellationToken ct = default)
    {
        var post = await _db.Posts.FirstOrDefaultAsync(p => p.Id == postId, ct);
        if (post is null) return false;
        post.Status = PostStatus.Approved;
        post.ModeratedById = adminId;
        post.ModeratedAt = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);
        return true;
    }
 
    public async Task<bool> RejectPostAsync(Guid postId, Guid adminId, string? feedback = null, CancellationToken ct = default)
    {
        var post = await _db.Posts.FirstOrDefaultAsync(p => p.Id == postId, ct);
        if (post is null) return false;
        post.Status = PostStatus.Rejected;
        post.ModeratedById = adminId;
        post.ModeratedAt = DateTimeOffset.UtcNow;
        post.RejectionReason = string.IsNullOrWhiteSpace(feedback) ? null : feedback.Trim();
        await _db.SaveChangesAsync(ct);
        return true;
    }
 
    // --- Comments ---
    public async Task<bool> DeleteCommentAsync(Guid commentId, CancellationToken ct = default)
    {
        var c = await _db.Comments.FirstOrDefaultAsync(x => x.Id == commentId, ct);
        if (c is null) return false;
        _db.Comments.Remove(c);
        await _db.SaveChangesAsync(ct);
        return true;
    }
 
    // --- Roles ---
    public async Task<bool> PromoteToManagerAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await _users.FindByIdAsync(userId.ToString());
        if (user is null) return false;
 
        if (!await _roles.RoleExistsAsync("Manager"))
            await _roles.CreateAsync(new IdentityRole<Guid>("Manager"));
 
        // ensure not already in role
        if (!await _users.IsInRoleAsync(user, "Manager"))
            await _users.AddToRoleAsync(user, "Manager");
 
        return true;
    }
 
    public async Task<bool> DemoteToUserAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await _users.FindByIdAsync(userId.ToString());
        if (user is null) return false;
 
        if (await _users.IsInRoleAsync(user, "Manager"))
            await _users.RemoveFromRoleAsync(user, "Manager");
 
        // ensure baseline "User" exists and assigned
        if (!await _roles.RoleExistsAsync("User"))
            await _roles.CreateAsync(new IdentityRole<Guid>("User"));
        if (!await _users.IsInRoleAsync(user, "User"))
            await _users.AddToRoleAsync(user, "User");
 
        return true;
    }
 
    // --- Reporting ---
    public async Task<byte[]> ExportPostsCsvAsync(DateTime from, DateTime to, CancellationToken ct = default)
    {
        var posts = await _db.Posts
            .AsNoTracking()
            .Include(p => p.Author)
            .Where(p => p.CreatedAt >= from && p.CreatedAt < to)
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync(ct);
 
        var sb = new StringBuilder();
        sb.AppendLine("PostId,Title,Author,CreatedAt,Status,IsPinned,Visibility");
        foreach (var p in posts)
        {
            var title = (p.Title ?? string.Empty).Replace("\"", "\"\"");
            sb.AppendLine($"{p.Id},\"{title}\",{p.Author.DisplayName},{p.CreatedAt:u},{p.Status},{p.IsPinned},{p.Visibility}");
        }
        return Encoding.UTF8.GetBytes(sb.ToString());
    }
}