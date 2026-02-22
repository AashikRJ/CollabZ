using Microproject.DTO;

namespace Microproject.Services
{
    public interface ICommentService
    {
        Task<CommentDto> CreateAsync(CommentCreateDto dto, Guid currentUserId, CancellationToken ct = default);
        Task<List<CommentDto>> GetByPostAsync(Guid postId, CancellationToken ct = default);
        Task<bool> DeleteAsync(Guid id, Guid currentUserId, bool isElevated, CancellationToken ct = default);
    }
}

