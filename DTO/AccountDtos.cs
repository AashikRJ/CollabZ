namespace Microproject.DTO;

public record LoginDto(string Email, string Password);

public record AuthResultDto(
    string AccessToken,
    string DisplayName,
    string Email,
    string[] Roles,
    Guid UserId,
    string? ProfilePictureUrl
);