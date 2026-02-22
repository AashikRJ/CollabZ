using System.Net;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microproject.DTO;
using Microproject.Entities;
using Microproject.Services;
using Microsoft.AspNetCore.Authorization;
using Microproject.Data; // if you want to validate DepartmentId exists

namespace Microproject.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly UserManager<AppUser> _users;
    private readonly IEmailService _email;
    private readonly IConfiguration _cfg;
    private readonly AppDbContext _db; // optional: for DepartmentId validation
    private readonly ITokenService _tokens;
    private readonly IConfiguration _config;

    public AuthController(
        UserManager<AppUser> users,
        IEmailService email,
        IConfiguration cfg,
        AppDbContext db, // optional but handy
        ITokenService tokens,
        IConfiguration config
    )
    {
        _users = users;
        _email = email;
        _cfg = cfg;
        _db = db;
        _tokens = tokens;
        _config = config;
    }

    // ---------------- REGISTER ----------------
    // ConfirmPassword + DepartmentId + Welcome email
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto, CancellationToken ct)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);

        var email = dto.Email.Trim();
        var existing = await _users.FindByEmailAsync(email);
        if (existing is not null)
            return Conflict(new { message = "Email already registered." });

        // (Optional) Validate department exists if provided
        if (dto.DepartmentId is not null)
        {
            var exists = await _db.Departments
                .AsNoTracking()
                .AnyAsync(d => d.Id == dto.DepartmentId.Value, ct);
            if (!exists) return BadRequest("Invalid department.");
        }

        var user = new AppUser
        {
            Id = Guid.NewGuid(),
            Email = email,
            UserName = email,
            DisplayName = dto.DisplayName.Trim(),
            DepartmentId = dto.DepartmentId,
            EmailConfirmed = true // MVP: skip email confirmation
        };

        var create = await _users.CreateAsync(user, dto.Password);
        if (!create.Succeeded) return BadRequest(create.Errors);

        await _users.AddToRoleAsync(user, "User");

        // Send Welcome email (don’t fail the request if SMTP hiccups)
        var welcomeHtml = $@"<h2>Welcome to CollabZ, {WebUtility.HtmlEncode(user.DisplayName)}!</h2>
<p>Your account was created successfully. Dive in and start collaborating.</p>";
        try { await _email.SendAsync(user.Email!, "Welcome to CollabZ", welcomeHtml, ct); } catch { }

        return Ok(new { user.Id, user.Email, user.DisplayName, user.DepartmentId });
    }

    // ---------------- FORGOT PASSWORD ----------------
    // Sends a reset link with token (Frontend handles the page)
    [HttpPost("forgot-password")]
    [AllowAnonymous]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordDto dto, CancellationToken ct)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);
    
        var email = dto.Email.Trim();
        var user = await _users.FindByEmailAsync(email);
    
        // Always return 200 to avoid revealing whether the email exists
        if (user is null) return Ok(new { sent = true });
    
        // Build reset link for your frontend
        var frontend = _config["Branding:FrontendUrl"] ?? "http://localhost:3000";
        var token = await _users.GeneratePasswordResetTokenAsync(user);
        var resetUrl =
            $"{frontend}/reset-password?email={Uri.EscapeDataString(user.Email!)}&token={Uri.EscapeDataString(token)}";
    
        // Send email (best effort)
        try
        {
            await _email.SendAsync(
                user.Email!,
                "Reset your CollabZ password",
                $@"<p>We received a request to reset your password.</p>
                <p><a href=""{WebUtility.HtmlEncode(resetUrl)}"">Reset your password</a></p>
                <p>If you didn't request this, you can safely ignore this email.</p>",
                ct
            );
        }
        catch { /* swallow errors for the API response */ }
    
        return Ok(new { sent = true });
    }

    // ---------------- RESET PASSWORD ----------------
    // Consumes token and sets new password; frontend should redirect to login on success
    [HttpPost("reset-password")]
    [AllowAnonymous]
    public async Task<IActionResult> ResetPassword(ResetPasswordDto dto, CancellationToken ct)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);
    
        var email = dto.Email.Trim();
        var user = await _users.FindByEmailAsync(email);
        if (user is null) return BadRequest("Invalid request.");
    
        // ⚠️ Do NOT decode here; the client already sent the raw token
        var token = dto.Token;
    
        var result = await _users.ResetPasswordAsync(user, token, dto.NewPassword);
        if (!result.Succeeded)
        {
            // Return readable reasons (e.g., “Invalid token.” / password policy)
            var msg = string.Join(" ", result.Errors.Select(e => e.Description));
            return BadRequest(msg);
        }
    
        // Optional: notify user
        try
        {
            await _email.SendAsync(
                user.Email!,
                "Your password was changed",
                
                "<p>Your password has been changed.If this wasn't you, contact support.</p>",
                ct
            );
        }
        catch { /* best-effort */ }
    
        return Ok(new { reset = true });
    }

    // ---- KEEP YOUR EXISTING LOGIN ACTION HERE (unchanged) ----
    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResultDto>> Login(LoginDto dto)
    {
        var user = await _users.Users.FirstOrDefaultAsync(x => x.Email == dto.Email);
        if (user is null || !user.IsActive) return Unauthorized();

        if (!await _users.CheckPasswordAsync(user, dto.Password)) return Unauthorized();

        var roles = await _users.GetRolesAsync(user);
        var jwt = await _tokens.CreateAsync(user, roles);
        return Ok(new AuthResultDto(jwt, user.DisplayName, user.Email!, roles.ToArray(), user.Id, user.ProfilePictureUrl));
    }
    
}
 
    


 
