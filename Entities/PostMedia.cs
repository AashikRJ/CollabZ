namespace Microproject.Entities;

public enum MediaType
{
    Image = 0,
    Video = 1
}

public class PostMedia
{
    public Guid Id { get; set; }
    public Guid PostId { get; set; }
    public Post Post { get; set; } = default!;
    public string Url { get; set; } = default!;
    public string? Caption { get; set; }
    public string ContentType { get; set; } = default!;
    public long SizeBytes { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    // ✅ new field
    public MediaType Type { get; set; } = MediaType.Image;

    // optional for videos
    public string? PosterUrl { get; set; }  // thumbnail image
    public int? DurationSeconds { get; set; }
}