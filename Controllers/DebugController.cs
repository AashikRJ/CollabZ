using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microproject.Services;

namespace Microproject.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DebugController : ControllerBase
    {
        private readonly IEmailService _email;
        private readonly IConfiguration _cfg;

        public DebugController(IEmailService email, IConfiguration cfg)
        {
            _email = email;
            _cfg = cfg;
        }

        /// <summary>
        /// Send a test email. Protects with ?key=... that must match Email:TestKey.
        /// </summary>
        [HttpGet("send-email")]
        [AllowAnonymous] // guarded by key below
        public async Task<IActionResult> SendEmail(
            [FromQuery] string to,
            [FromQuery] string? sub = "Test CollabZ Email",
            [FromQuery] string? body = "<p>Hello from CollabZ test endpoint.</p>",
            [FromQuery] string? key = null,
            CancellationToken ct = default)
        {
            var expected = _cfg["Email:TestKey"];
            if (string.IsNullOrWhiteSpace(expected) || key != expected)
                return Unauthorized("Missing or invalid key.");

            if (string.IsNullOrWhiteSpace(to))
                return BadRequest("Query param 'to' is required.");

            await _email.SendAsync(to, sub!, body!, ct);
            return Ok(new { sent = true, to, sub });
        }
    }
}