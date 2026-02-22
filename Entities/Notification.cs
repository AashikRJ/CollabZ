namespace Microproject.Entities;

public enum NotificationType
{
    PostApproved,
    PostRejected,
    PostCommented,
    CommentReplied,
    RoleChanged,
    CommentCreated,
    ReplyCreated
}

public class Notification
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }              // receiver
    public AppUser? User { get; set; }

    public NotificationType Type { get; set; }
    public Guid? PostId { get; set; }
    public Guid? CommentId { get; set; }
    public string? Title { get; set; }            // short heading
    public string? Message { get; set; }          // descriptive text
    public bool IsRead { get; set; } = false;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}