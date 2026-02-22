using Microsoft.AspNetCore.Http;

namespace Microproject.Services
{
    public interface IStorageService
    {
        /// <summary>
        /// Saves an image file and returns (url, contentType, size).
        /// </summary>
        Task<(string url, string contentType, long sizeBytes)> SaveImageAsync(IFormFile file, CancellationToken ct = default);

        /// <summary>
        /// Saves any file (image or video) and returns (url, contentType, size, type).
        /// type = "image" | "video" | "file"
        /// </summary>
        Task<(string url, string contentType, long sizeBytes, string type)> SaveFileAsync(IFormFile file, CancellationToken ct = default);
    }
}