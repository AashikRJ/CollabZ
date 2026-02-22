using System.ComponentModel.DataAnnotations;

namespace Microproject.DTO
{
    public class ChangeRoleDto
    {
        [Required] public string Role { get; set; } = default!; // "User" or "Manager"
        public string? Reason { get; set; }                     // optional note to include in email
    }
}