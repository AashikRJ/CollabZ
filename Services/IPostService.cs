using Microproject.DTO;

namespace Microproject.Services
{
    public interface IPostService
    {
        // Create
        Task<PostDto> CreateAsync(Guid authorId, PostCreateDto dto, CancellationToken ct = default);

        // Read
        Task<PostDto?> GetAsync(Guid id, Guid currentUserId, CancellationToken ct = default);
        Task<bool> RejectAsync(Guid id, Guid adminId, string? reason, CancellationToken ct = default);

        // Query (paged)
        Task<(IEnumerable<PostDto> items, int total)> QueryAsync(
            Guid currentUserId,
            Guid? departmentId,
            string? q,
            int page,
            int pageSize,
            CancellationToken ct = default);

        // Update
        Task<PostDto?> UpdateAsync(Guid id, Guid currentUserId, PostUpdateDto dto, bool isElevated, CancellationToken ct = default);

        // Delete
        Task<bool> DeleteAsync(Guid id, Guid currentUserId, bool isElevated, CancellationToken ct = default);

        // Admin moderation
        Task<bool> ApproveAsync(Guid id, Guid adminId, CancellationToken ct = default);
        

        // Manager actions
        Task<bool> PinAsync(Guid id, Guid managerId, CancellationToken ct = default);
        Task<bool> UnpinAsync(Guid id, Guid managerId, CancellationToken ct = default);
        
    }
}