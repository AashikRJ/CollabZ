using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using System.Net;

namespace Microproject.Services
{
    public class CloudinaryStorageService : IStorageService
    {
        private readonly Cloudinary _cloud;

        public CloudinaryStorageService(IConfiguration cfg)
        {
            var cloud  = cfg["Cloudinary:CloudName"];
            var key    = cfg["Cloudinary:ApiKey"];
            var secret = cfg["Cloudinary:ApiSecret"];

            if (string.IsNullOrWhiteSpace(cloud) ||
                string.IsNullOrWhiteSpace(key) ||
                string.IsNullOrWhiteSpace(secret))
            {
                throw new InvalidOperationException("Cloudinary credentials are missing.");
            }

            _cloud = new Cloudinary(new Account(cloud, key, secret));
            _cloud.Api.Secure = true;
        }

        // Image-only convenience
        public async Task<(string url, string contentType, long sizeBytes)>
            SaveImageAsync(IFormFile file, CancellationToken ct = default)
        {
            if (file is null || file.Length == 0)
                throw new InvalidOperationException("Empty file.");

            await using var stream = file.OpenReadStream();

            var upload = new ImageUploadParams
            {
                File          = new FileDescription(file.FileName, stream),
                Folder        = "collabz",
                UseFilename   = true,
                UniqueFilename= true,
                Overwrite     = false
            };

            // NOTE: don't pass ct here to avoid overload mismatch
            var result = await _cloud.UploadAsync(upload);
            EnsureOk(result);

            var url = result.SecureUrl?.ToString() ?? result.Url?.ToString() ?? "";
            return (url, file.ContentType ?? "image/*", file.Length);
        }

        // Generic: image / video / raw
        public async Task<(string url, string contentType, long sizeBytes, string type)>
            SaveFileAsync(IFormFile file, CancellationToken ct = default)
        {
            if (file is null || file.Length == 0)
                throw new InvalidOperationException("Empty file.");

            var contentType = file.ContentType ?? "application/octet-stream";
            var isVideo = contentType.StartsWith("video/", StringComparison.OrdinalIgnoreCase);
            var isImage = contentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase);

            await using var stream = file.OpenReadStream();

            UploadResult result;
            string type;

            if (isVideo)
            {
                var upload = new VideoUploadParams
                {
                    File           = new FileDescription(file.FileName, stream),
                    Folder         = "collabz",
                    UseFilename    = true,
                    UniqueFilename = true,
                    Overwrite      = false
                };
                result = await _cloud.UploadAsync(upload); // no ct
                type = "video";
            }
            else if (isImage)
            {
                var upload = new ImageUploadParams
                {
                    File           = new FileDescription(file.FileName, stream),
                    Folder         = "collabz",
                    UseFilename    = true,
                    UniqueFilename = true,
                    Overwrite      = false
                };
                result = await _cloud.UploadAsync(upload); // no ct
                type = "image";
            }
            else
            {
                var upload = new RawUploadParams
                {
                    File           = new FileDescription(file.FileName, stream),
                    Folder         = "collabz",
                    UseFilename    = true,
                    UniqueFilename = true,
                    Overwrite      = false
                };
                result = await _cloud.UploadAsync(upload); // no ct
                type = "raw";
            }

            EnsureOk(result);

            var url = result.SecureUrl?.ToString() ?? result.Url?.ToString() ?? "";
            return (url, contentType, file.Length, type);
        }

        private static void EnsureOk(UploadResult result)
        {
            if (result.StatusCode != HttpStatusCode.OK &&
                result.StatusCode != HttpStatusCode.Created)
            {
                var msg = result.Error?.Message ?? "Unknown Cloudinary error";
                throw new InvalidOperationException($"Cloudinary upload failed: {msg}");
            }
        }
    }
}