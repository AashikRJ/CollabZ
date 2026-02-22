using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microproject.Services;

namespace Microproject.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Manager")]
public class ManagerController : ControllerBase
{
    private readonly IPostService _posts;
    public ManagerController(IPostService posts) => _posts = posts;

    private Guid CurrentUserId()
    {
        var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
        return Guid.Parse(sub!);
    }

    [HttpPost("posts/{id:guid}/pin")]
    public async Task<IActionResult> Pin(Guid id, CancellationToken ct)
    {
        var ok = await _posts.PinAsync(id, CurrentUserId(), ct);
        return ok ? Ok(new { pinned = true }) : NotFound();
    }

    [HttpPost("posts/{id:guid}/unpin")]
    public async Task<IActionResult> Unpin(Guid id, CancellationToken ct)
    {
        var ok = await _posts.UnpinAsync(id, CurrentUserId(), ct);
        return ok ? Ok(new { pinned = false }) : NotFound();
    }
}