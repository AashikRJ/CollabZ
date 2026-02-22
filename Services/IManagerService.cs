namespace Microproject.Services;
 
public interface IManagerService
{
    Task<bool> PinAsync(Guid postId, Guid managerId, CancellationToken ct = default);
    Task<bool> UnpinAsync(Guid postId, Guid managerId, CancellationToken ct = default);
    Task<byte[]> WeeklySummaryCsvAsync(Guid managerId, DateTime weekStart, CancellationToken ct = default);
}