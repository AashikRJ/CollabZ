using System.ComponentModel.DataAnnotations;

namespace Microproject.DTO
{
    public class EmailTestDto
    {
        [Required, EmailAddress] public string To { get; set; } = default!;
        public string Subject { get; set; } = "Test from CollabZ";
        public string HtmlBody { get; set; } = "<h3>Hello from CollabZ backend 👋</h3><p>This is a test email.</p>";
    }
}