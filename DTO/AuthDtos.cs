using System.ComponentModel.DataAnnotations;

namespace Microproject.DTO
{
   public class RegisterDto
    {
        [Required, EmailAddress] 
        public string Email { get; set; } = default!;

        [Required] 
        public string DisplayName { get; set; } = default!;

        [Required, MinLength(8)] 
        public string Password { get; set; } = default!;

        [Required, Compare(nameof(Password), ErrorMessage = "Passwords do not match.")]
        public string ConfirmPassword { get; set; } = default!;

        // 👇 user chooses department during sign up
        public Guid? DepartmentId { get; set; }
    }

    public class ForgotPasswordDto
    {
        [Required, EmailAddress] public string Email { get; set; } = default!;
    }

    public class ResetPasswordDto
    {
        [Required, EmailAddress] public string Email { get; set; } = default!;
        [Required] public string Token { get; set; } = default!;
        [Required, MinLength(8)] public string NewPassword { get; set; } = default!;
        [Required, Compare(nameof(NewPassword), ErrorMessage = "Passwords do not match.")]
        public string ConfirmNewPassword { get; set; } = default!;
    }
}


