using System.Globalization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microproject.Data;
 
namespace Microproject.Controllers;
 
[ApiController]
[Route("api/admin/reports")] // base route
[Authorize(Roles = "Admin")]
public class AdminReportsController : ControllerBase
{
    private readonly AppDbContext _db;
    public AdminReportsController(AppDbContext db) => _db = db;
 
    // GET /api/admin/reports/posts?from=2025-09-01&to=2025-09-30
    [HttpGet("posts")]
    public async Task<IActionResult> PostsCsv(
        [FromQuery] DateTimeOffset from,
        [FromQuery] DateTimeOffset to,
        CancellationToken ct)
    {
        if (from == default || to == default)
            return BadRequest("Provide both 'from' and 'to' in ISO 8601 (e.g., 2025-09-01 or 2025-09-01T00:00:00Z).");
 
        // Normalize to UTC and make 'to' exclusive
        var fromUtc = from.ToUniversalTime();
        var toUtcExclusive = new DateTimeOffset(to.ToUniversalTime().Date.AddDays(1), TimeSpan.Zero);
 
        if (toUtcExclusive <= fromUtc)
            return BadRequest("'to' must be on/after 'from'.");
 
        var items = await _db.Posts
            .AsNoTracking()
            .Include(p => p.Author)
            .Where(p => p.CreatedAt >= fromUtc && p.CreatedAt < toUtcExclusive)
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
                p.CreatedAt
            })
            .ToListAsync(ct);
 
        var sb = new System.Text.StringBuilder();
        sb.AppendLine("Id,Title,Status,Visibility,IsPinned,IsArchived,AuthorName,AuthorEmail,CreatedAt");
 
        static string Esc(string? s) => $"\"{(s ?? string.Empty).Replace("\"", "\"\"")}\"";
 
        foreach (var x in items)
        {
            sb.AppendLine(string.Join(",",
                x.Id,
                Esc(x.Title),
                x.Status,
                x.Visibility,
                x.IsPinned,
                x.IsArchived,
                Esc(x.AuthorName),
                Esc(x.AuthorEmail),
                // Always format as UTC
                x.CreatedAt.ToUniversalTime().ToString("yyyy-MM-dd HH:mm:ss'Z'", CultureInfo.InvariantCulture)
            ));
        }
 
        var bytes = System.Text.Encoding.UTF8.GetBytes(sb.ToString());
        var fileName = $"posts_{fromUtc:yyyyMMdd}_{toUtcExclusive.AddDays(-1):yyyyMMdd}.csv";
        return File(bytes, "text/csv", fileName);
    }
}
 