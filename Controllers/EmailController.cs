using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microproject.DTO;
using Microproject.Services;

namespace Microproject.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize] // keep this; just login in Swagger to call it
public class EmailController : ControllerBase
{
    private readonly IEmailService _email;
    public EmailController(IEmailService email) => _email = email;

    [HttpPost("test")]
    public async Task<IActionResult> SendTest(EmailTestDto dto, CancellationToken ct)
    {
        await _email.SendAsync(dto.To, dto.Subject, dto.HtmlBody, ct);
        return Ok(new { sent = true, to = dto.To });
    }
}