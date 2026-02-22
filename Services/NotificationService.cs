using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microproject.Data;
using Microproject.DTO;
using Microproject.Entities;
using Microproject.Realtime;
using System.Diagnostics;

namespace Microproject.Services;

public class NotificationService : INotificationService
{
    private readonly AppDbContext _db;
    private readonly IHubContext<WallHub> _hub;

    public NotificationService(AppDbContext db, IHubContext<WallHub> hub)
    {
        _db = db;
        _hub = hub;
    }

    public async Task CreateAsync(
        Guid userId,
        NotificationType type,
        Guid? postId,
        Guid? commentId,
        string? title,
        string? message,
        CancellationToken ct = default)
    {
        var entity = new Notification
        {
            UserId = userId,
            Type = type,
            PostId = postId,
            CommentId = commentId,
            Title = title,
            Message = message
        };

        _db.Notifications.Add(entity);
        await _db.SaveChangesAsync(ct);

        // DEBUG log to know we're here
        Console.WriteLine($"[Notify] Created {type} for user {userId}, notifId={entity.Id}");

        // Push to the user's group
        await _hub.Clients.Group($"user:{userId}")
            .SendAsync("NotificationCreated", new
            {
                id = entity.Id,
                type = entity.Type.ToString(),
                postId = entity.PostId,
                commentId = entity.CommentId,
                title = entity.Title,
                message = entity.Message,
                isRead = entity.IsRead,
                createdAt = entity.CreatedAt
            }, ct);

        // Update unread count badge
        var unread = await _db.Notifications
            .AsNoTracking()
            .CountAsync(n => n.UserId == userId && !n.IsRead, ct);

        await _hub.Clients.Group($"user:{userId}")
            .SendAsync("NotificationUnreadCount", new { count = unread }, ct);

        Console.WriteLine($"[Notify] Broadcasted to group user:{userId} (unread={unread})");
    }

    public async Task<(IEnumerable<NotificationDto> items, int total)> ListAsync(Guid userId, bool? unreadOnly, int page, int pageSize, CancellationToken ct = default)
    {
        if (page < 1) page = 1;
        if (pageSize < 1 || pageSize > 100) pageSize = 10;

        var q = _db.Notifications.AsNoTracking().Where(n => n.UserId == userId);
        if (unreadOnly == true) q = q.Where(n => !n.IsRead);

        var total = await q.CountAsync(ct);

        var items = await q
            .OrderByDescending(n => n.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(n => new NotificationDto(
                n.Id, n.Type.ToString(), n.PostId, n.CommentId, n.Title, n.Message, n.IsRead, n.CreatedAt
            ))
            .ToListAsync(ct);

        return (items, total);
    }

    public async Task<int> MarkReadAsync(Guid userId, IEnumerable<Guid> ids, CancellationToken ct = default)
    {
        var toMark = await _db.Notifications.Where(n => n.UserId == userId && ids.Contains(n.Id)).ToListAsync(ct);
        foreach (var n in toMark) n.IsRead = true;
        await _db.SaveChangesAsync(ct);

        // Optional: push count update after marking read
        var unread = await _db.Notifications.AsNoTracking().CountAsync(n => n.UserId == userId && !n.IsRead, ct);
        await _hub.Clients.Group($"user:{userId}")
            .SendAsync("NotificationUnreadCount", new { count = unread }, ct);

        return toMark.Count;
    }
}