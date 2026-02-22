using System.Globalization;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microproject.Data;
using Microproject.Entities;
 
namespace Microproject.Controllers;
 
[ApiController]
[Route("api/manager/reports")]
[Authorize(Roles = "Manager")]
public class ManagerReportsController : ControllerBase
{
    private readonly AppDbContext _db;
    public ManagerReportsController(AppDbContext db) => _db = db;
 
    // GET /api/manager/reports/weekly?weekStart=2025-09-08
    // Exports CSV of posts in the Manager's department from weekStart (Mon) to weekStart+7 days (exclusive).
    [HttpGet("weekly")]
    public async Task<IActionResult> Weekly(
        [FromQuery] DateTimeOffset weekStart,
        CancellationToken ct)
    {
        if (weekStart == default)
            return BadRequest("Provide 'weekStart' in ISO 8601 (e.g., 2025-09-08 or 2025-09-08T00:00:00Z).");
 
        // Identify current manager
        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirst("sub")?.Value;
        if (string.IsNullOrWhiteSpace(userIdStr)) return Unauthorized();
        var userId = Guid.Parse(userIdStr);
 
        // Load manager's department
        var mgr = await _db.Users.AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new { u.Id, u.DepartmentId })
            .FirstOrDefaultAsync(ct);
 
        if (mgr is null) return Unauthorized();
        if (mgr.DepartmentId is null)
            return BadRequest("Manager has no DepartmentId set; cannot scope weekly report.");
 
        // Normalize window to UTC. Week = [start, start+7d)
        var startUtc = weekStart.ToUniversalTime().Date;
        var endUtcExclusive = startUtc.AddDays(7);
 
        // Pull department posts in week window.
        // Typical summary shows only Approved posts; tweak if you want all statuses.
        var q = _db.Posts.AsNoTracking()
            .Include(p => p.Author)
            .Where(p =>
                p.DepartmentId == mgr.DepartmentId &&
                p.CreatedAt >= startUtc &&
                p.CreatedAt < endUtcExclusive &&
                p.Status == PostStatus.Approved);
 
        // Project with lightweight aggregates
        var rows = await q
            .OrderBy(p => p.CreatedAt)
            .Select(p => new
            {
                p.Id,
                p.Title,
                p.Status,
                p.Visibility,
                p.IsPinned,
                p.IsArchived,
                AuthorName = p.Author.DisplayName,
                AuthorEmail = p.Author.Email,
                p.CreatedAt,
                CommentsCount = _db.Comments.Count(c => c.PostId == p.Id)
            })
            .ToListAsync(ct);
 
        // Build CSV
        var sb = new System.Text.StringBuilder();
        sb.AppendLine("Date,PostId,Title,Status,Visibility,IsPinned,IsArchived,AuthorName,AuthorEmail,CommentsCount,CreatedAt");
 
        static string Esc(string? s) => $"\"{(s ?? string.Empty).Replace("\"", "\"\"")}\"";
 
        foreach (var x in rows)
        {
            sb.AppendLine(string.Join(",",
                x.CreatedAt.ToUniversalTime().ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                x.Id,
                Esc(x.Title),
                x.Status,
                x.Visibility,
                x.IsPinned,
                x.IsArchived,
                Esc(x.AuthorName),
                Esc(x.AuthorEmail),
                x.CommentsCount,
                x.CreatedAt.ToUniversalTime().ToString("yyyy-MM-dd HH:mm:ss'Z'", CultureInfo.InvariantCulture)
            ));
        }
 
        var bytes = System.Text.Encoding.UTF8.GetBytes(sb.ToString());
        var fileName = $"manager_week_{startUtc:yyyyMMdd}_{endUtcExclusive.AddDays(-1):yyyyMMdd}.csv";
        return File(bytes, "text/csv", fileName);
    }
}
 