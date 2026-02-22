using Microproject.Entities;
 
namespace Microproject.Services;
 
public interface IAdminService
{
    // posts
    Task<bool> ApprovePostAsync(Guid postId, Guid adminId, CancellationToken ct = default);
    Task<bool> RejectPostAsync(Guid postId, Guid adminId, string? feedback = null, CancellationToken ct = default);
 
    // comments
    Task<bool> DeleteCommentAsync(Guid commentId, CancellationToken ct = default);
 
    // roles
    Task<bool> PromoteToManagerAsync(Guid userId, CancellationToken ct = default);
    Task<bool> DemoteToUserAsync(Guid userId, CancellationToken ct = default);
 
    // reporting
    Task<byte[]> ExportPostsCsvAsync(DateTime from, DateTime to, CancellationToken ct = default);
}