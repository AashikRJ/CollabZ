using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;

namespace Microproject.Services;

public class LocalStorageService : IStorageService
{
    private readonly string _uploadsRoot;
    private readonly string _basePath;
    public LocalStorageService(IWebHostEnvironment env)
    {
        _uploadsRoot = Path.Combine(env.WebRootPath ?? "wwwroot", "uploads");
        Directory.CreateDirectory(_uploadsRoot);
        _basePath = "/uploads";
    }

    public async Task<(string url, string contentType, long sizeBytes)> SaveImageAsync(IFormFile file, CancellationToken ct = default)
    {
        if (file.Length == 0) throw new InvalidOperationException("Empty file.");
        var ext = Path.GetExtension(file.FileName);
        var name = $"{Guid.NewGuid():N}{ext}";
        var fullPath = Path.Combine(_uploadsRoot, name);

        using (var fs = new FileStream(fullPath, FileMode.CreateNew))
        {
            await file.CopyToAsync(fs, ct);
        }

        var url = $"{_basePath}/{name}".Replace('\\','/');
        return (url, file.ContentType ?? "application/octet-stream", file.Length);
    }

    // ✅ New unified method
    public async Task<(string url, string contentType, long sizeBytes, string type)> SaveFileAsync(IFormFile file, CancellationToken ct = default)
    {
        if (file.Length == 0) throw new InvalidOperationException("Empty file.");

        var contentType = file.ContentType ?? "application/octet-stream";
        var type = contentType.StartsWith("video/", StringComparison.OrdinalIgnoreCase) ? "video"
                  : contentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase) ? "image"
                  : "file";

        var ext = Path.GetExtension(file.FileName);
        if (string.IsNullOrEmpty(ext))
        {
            // fallback by type
            ext = type == "video" ? ".mp4" : type == "image" ? ".png" : ".bin";
        }

        var name = $"{Guid.NewGuid():N}{ext}";
        var fullPath = Path.Combine(_uploadsRoot, name);

        using (var fs = new FileStream(fullPath, FileMode.CreateNew))
        {
            await file.CopyToAsync(fs, ct);
        }

        var url = $"{_basePath}/{name}".Replace('\\','/');
        return (url, contentType, file.Length, type);
    }
}