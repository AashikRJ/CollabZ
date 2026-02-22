using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microproject.DTO;
using Microproject.Services;
using Microproject.Data;
using System.Data.Common;
using Microsoft.EntityFrameworkCore;

namespace Microproject.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly INotificationService _notifications;
    private readonly AppDbContext _db;
    public NotificationsController(INotificationService notifications, AppDbContext db)
    {
        _notifications = notifications;
        _db = db;
    }

    private Guid CurrentUserId()
    {
        var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
        return Guid.Parse(sub!);
    }

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] bool? unreadOnly = null, [FromQuery] int page = 1, [FromQuery] int pageSize = 10, CancellationToken ct = default)
    {
        var (items, total) = await _notifications.ListAsync(CurrentUserId(), unreadOnly, page, pageSize, ct);
        return Ok(new { page, pageSize, total, items });
    }

    [HttpPatch("read")]
    public async Task<IActionResult> MarkRead([FromBody] MarkReadDto dto, CancellationToken ct)
    {
        if (dto?.Ids is null || dto.Ids.Length == 0) return BadRequest("No ids provided.");
        var count = await _notifications.MarkReadAsync(CurrentUserId(), dto.Ids, ct);
        return Ok(new { updated = count });
    }
    [HttpGet("unread-count")]
    public async Task<IActionResult> UnreadCount(CancellationToken ct)
    {
        var userId = CurrentUserId();
        var count = await _db.Notifications
            .AsNoTracking()
            .CountAsync(n => n.UserId == userId && !n.IsRead, ct);

        return Ok(new { count });
    }

    // 🔔 Mark ALL as read (for “Mark all as read” in the bell menu)
    [HttpPatch("read-all")]
    public async Task<IActionResult> MarkAllRead(CancellationToken ct)
    {
        var userId = CurrentUserId();
        var all = await _db.Notifications.Where(n => n.UserId == userId && !n.IsRead).ToListAsync(ct);
        foreach (var n in all) n.IsRead = true;
        await _db.SaveChangesAsync(ct);
        return Ok(new { updated = all.Count });
    }
}

