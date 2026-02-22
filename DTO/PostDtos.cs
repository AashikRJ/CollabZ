namespace Microproject.DTO;

public record MediaItemDto(
    string Url,
    string? Caption,
    string Type,        // "image" | "video"
    string ContentType  // e.g. "image/jpeg" | "video/mp4"
);

public record PostCreateDto(
    string Title,
    string Content,
    string Visibility,          // "Public" | "Department" | "Private"
    Guid? DepartmentId,
    List<MediaItemDto>? Media
);

public record PostUpdateDto(
    string Title,
    string Content,
    string Visibility,
    Guid? DepartmentId,
    bool IsArchived,
    List<MediaItemDto>? Media
);

public record PostDto(
    Guid Id,
    string Title,
    string Content,
    string AuthorName,
    Guid AuthorId,
    string? AuthorAvatarUrl,
    string Status,
    bool IsPinned,
    bool IsArchived,
    string Visibility,
    Guid? DepartmentId,
    DateTimeOffset CreatedAt,
    DateTimeOffset? UpdatedAt,
    List<MediaItemDto> Media
);