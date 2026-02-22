using Microproject.DTO;
using Microproject.Entities;

namespace Microproject.Services;

public interface INotificationService
{
    Task CreateAsync(Guid userId, NotificationType type, Guid? postId, Guid? commentId, string? title, string? message, CancellationToken ct = default);
    Task<(IEnumerable<NotificationDto> items, int total)> ListAsync(Guid userId, bool? unreadOnly, int page, int pageSize, CancellationToken ct = default);
    Task<int> MarkReadAsync(Guid userId, IEnumerable<Guid> ids, CancellationToken ct = default);
}