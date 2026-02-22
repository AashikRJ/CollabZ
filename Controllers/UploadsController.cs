using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Http; // IFormFile
using Microproject.Entities;
using Microproject.Services;

namespace Microproject.Controllers;

public class FileUploadDto
{
    // must be named "file" in multipart/form-data
    public IFormFile file { get; set; } = default!;
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UploadsController : ControllerBase
{
    private static readonly HashSet<string> ImageContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/png", "image/jpeg", "image/webp", "image/gif"
    };

    private static readonly HashSet<string> VideoContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "video/mp4", "video/webm", "video/quicktime" // mp4, webm, mov
    };

    private readonly IStorageService _storage;
    private readonly UserManager<AppUser> _users;

    public UploadsController(IStorageService storage, UserManager<AppUser> users)
    {
        _storage = storage;
        _users = users;
    }

    private Guid CurrentUserId()
    {
        var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
        return Guid.Parse(sub!);
    }

    /// <summary>
    /// Unified upload for images and videos. Returns { url, contentType, size, type } with type = "image" | "video".
    /// </summary>
    /// <remarks>
    /// In Swagger: form-data, key=<b>file</b>, type=file.
    /// </remarks>
    [HttpPost("files")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(524_288_000)] // 500 MB
    [RequestFormLimits(MultipartBodyLengthLimit = 524_288_000)]
    public async Task<IActionResult> UploadFile([FromForm] FileUploadDto dto, CancellationToken ct)
    {
        if (dto.file is null || dto.file.Length == 0)
            return BadRequest("file is required (form-data).");

        // Let storage decide image/video by content-type/extension and return the label
        var (url, contentType, size, type) = await _storage.SaveFileAsync(dto.file, ct);
        return Ok(new { url, contentType, size, type }); // type: "image" | "video"
    }

    /// <summary>
    /// Image-only upload (legacy). Returns { url, contentType, size }.
    /// </summary>
    [HttpPost("images")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(50_000_000)] // 50 MB
    [RequestFormLimits(MultipartBodyLengthLimit = 50_000_000)]
    public async Task<IActionResult> UploadImage([FromForm] FileUploadDto dto, CancellationToken ct)
    {
        if (dto.file is null || dto.file.Length == 0)
            return BadRequest("file is required (form-data).");

        if (!ImageContentTypes.Contains(dto.file.ContentType))
            return BadRequest("Only png/jpeg/webp/gif images are allowed.");

        // If you prefer to route images through the unified path, replace with SaveFileAsync and return the same shape.
        var (url, contentType, size) = await _storage.SaveImageAsync(dto.file, ct);
        return Ok(new { url, contentType, size });
    }

    /// <summary>
    /// Uploads the current user's profile picture and updates their profile. Returns { url }.
    /// </summary>
    [HttpPost("profile-picture")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(5_000_000)] // 5 MB for avatars
    [RequestFormLimits(MultipartBodyLengthLimit = 5_000_000)]
    public async Task<IActionResult> UploadProfilePicture([FromForm] FileUploadDto dto, CancellationToken ct)
    {
        if (dto.file is null || dto.file.Length == 0)
            return BadRequest("file is required (form-data).");

        if (!ImageContentTypes.Contains(dto.file.ContentType))
            return BadRequest("Only png/jpeg/webp/gif images are allowed.");

        var (url, _, _) = await _storage.SaveImageAsync(dto.file, ct);

        var userId = CurrentUserId().ToString();
        var user = await _users.FindByIdAsync(userId);
        if (user is null) return Unauthorized();

        user.ProfilePictureUrl = url;
        var result = await _users.UpdateAsync(user);
        if (!result.Succeeded) return BadRequest(result.Errors);

        return Ok(new { url });
    }
}