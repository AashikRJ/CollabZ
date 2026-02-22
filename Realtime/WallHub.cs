using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microproject.Data;

namespace Microproject.Realtime;

// Authenticated clients only
[Authorize]
public class WallHub : Hub
{
    private readonly AppDbContext _db;
    public WallHub(AppDbContext db) => _db = db;

    public override async Task OnConnectedAsync()
    {
        var userId = Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value
                  ?? Context.User?.FindFirst("sub")?.Value;

        if (!string.IsNullOrEmpty(userId))
        {
            // user-specific group
            await Groups.AddToGroupAsync(Context.ConnectionId, $"user:{userId}");
        }

        // department group (if any)
        if (Guid.TryParse(userId, out var uid))
        {
            var deptId = await _db.Users.AsNoTracking()
                .Where(u => u.Id == uid)
                .Select(u => u.DepartmentId)
                .FirstOrDefaultAsync();
            if (deptId is not null)
            {
                await Groups.AddToGroupAsync(Context.ConnectionId, $"dept:{deptId}");
            }
        }

        await base.OnConnectedAsync();
    }

    // clean up groups on disconnect
    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var userId = Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value
                  ?? Context.User?.FindFirst("sub")?.Value;

        if (!string.IsNullOrEmpty(userId))
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"user:{userId}");
        }

        if (Guid.TryParse(userId, out var uid))
        {
            var deptId = await _db.Users.AsNoTracking()
                .Where(u => u.Id == uid)
                .Select(u => u.DepartmentId)
                .FirstOrDefaultAsync();
            if (deptId is not null)
            {
                await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"dept:{deptId}");
            }
        }

        await base.OnDisconnectedAsync(exception);
    }

    // Optional: let clients join a post-specific thread room
    public Task JoinPost(Guid postId) =>
        Groups.AddToGroupAsync(Context.ConnectionId, $"post:{postId}");

    public Task LeavePost(Guid postId) =>
        Groups.RemoveFromGroupAsync(Context.ConnectionId, $"post:{postId}");
}