using System.Text;
using Microsoft.EntityFrameworkCore;
using Microproject.Data;
 
namespace Microproject.Services;
 
public class ManagerService : IManagerService
{
    private readonly AppDbContext _db;
    public ManagerService(AppDbContext db) => _db = db;
 
    public async Task<bool> PinAsync(Guid postId, Guid managerId, CancellationToken ct = default)
    {
        var post = await _db.Posts.FirstOrDefaultAsync(p => p.Id == postId, ct);
        if (post is null) return false;
 
        post.IsPinned = true;
        post.PinnedById = managerId;
        post.PinnedAt = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);
        return true;
    }
 
    public async Task<bool> UnpinAsync(Guid postId, Guid managerId, CancellationToken ct = default)
    {
        var post = await _db.Posts.FirstOrDefaultAsync(p => p.Id == postId, ct);
        if (post is null) return false;
 
        post.IsPinned = false;
        post.PinnedById = null;
        post.PinnedAt = null;
        await _db.SaveChangesAsync(ct);
        return true;
    }
 
    public async Task<byte[]> WeeklySummaryCsvAsync(Guid managerId, DateTime weekStart, CancellationToken ct = default)
    {
        var weekEnd = weekStart.AddDays(7);
        var posts = await _db.Posts
            .Include(p => p.Author)
            .Where(p => p.CreatedAt >= weekStart && p.CreatedAt < weekEnd)
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync(ct);
 
        var sb = new StringBuilder();
        sb.AppendLine("PostId,Title,Author,CreatedAt,IsPinned");
        foreach (var p in posts)
        {
            sb.AppendLine($"{p.Id},\"{p.Title.Replace("\"", "\"\"")}\",{p.Author.DisplayName},{p.CreatedAt:u},{p.IsPinned}");
        }
 
        return Encoding.UTF8.GetBytes(sb.ToString());
    }
}