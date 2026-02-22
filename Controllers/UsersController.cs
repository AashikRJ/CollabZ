using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore; // only if you use EF calls elsewhere
using Microproject.DTO;
using Microproject.Entities;
 
namespace Microproject.Controllers;
 
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UsersController : ControllerBase
{
    private readonly UserManager<AppUser> _users;
 
    public UsersController(UserManager<AppUser> users)
        => _users = users;
 
    private Guid CurrentUserId()
    {
        // Support both standard NameIdentifier and "sub" (from JWT)
        var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
               ?? User.FindFirst("sub")?.Value;
        return Guid.Parse(sub!);
    }
 
    [HttpGet("me")]
    public async Task<ActionResult<MeDto>> Me()
    {
        var id = CurrentUserId();
        var u = await _users.FindByIdAsync(id.ToString());
        if (u is null) return Unauthorized();
 
        var roles = await _users.GetRolesAsync(u);
        return Ok(new MeDto(
            u.Id,
            u.DisplayName,
            u.Email!,
            roles.ToArray(),
            u.ProfilePictureUrl
        ));
    }
 
    // PUT: /api/users/me/profile-picture
    [HttpPut("me/profile-picture")]
    public async Task<IActionResult> SetProfilePicture([FromBody] SetAvatarDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Url))
            return BadRequest("Url is required.");
 
        // get current user
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) 
                  ?? User.FindFirst("sub")?.Value;
        if (string.IsNullOrEmpty(userId)) return Unauthorized();
 
        var user = await _users.FindByIdAsync(userId);
        if (user is null) return NotFound();
 
        user.ProfilePictureUrl = dto.Url.Trim();
 
        var result = await _users.UpdateAsync(user);
        if (!result.Succeeded)
            return BadRequest(result.Errors);
 
        // return minimal user info with updated avatar
        return Ok(new
        {
            user.Id,
            user.DisplayName,
            user.ProfilePictureUrl
        });
    }
 
    // Public minimal profile lookup by id (no auth required)
    [AllowAnonymous]
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<object>> GetById(Guid id)
    {
        var u = await _users.FindByIdAsync(id.ToString());
        if (u is null) return NotFound();
 
        return Ok(new
        {
            id = u.Id,
            displayName = u.DisplayName,
            profilePictureUrl = u.ProfilePictureUrl
        });
    }
}
 