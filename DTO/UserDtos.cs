namespace Microproject.DTO;
 
public record MeDto(
    Guid Id,
    string DisplayName,
    string Email,
    string[] Roles,
    string? ProfilePictureUrl
);
 
public record UpdateProfilePictureDto(string Url);
public record SetAvatarDto(String Url);
 