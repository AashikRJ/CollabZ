namespace Microproject.DTO;

public record NotificationDto(
    Guid Id,
    string Type,
    Guid? PostId,
    Guid? CommentId,
    string? Title,
    string? Message,
    bool IsRead,
    DateTimeOffset CreatedAt
);

public record MarkReadDto(Guid[] Ids);