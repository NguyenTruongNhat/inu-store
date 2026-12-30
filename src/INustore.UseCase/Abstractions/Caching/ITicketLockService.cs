namespace INuStore.UseCase.Abstractions.Caching;

public interface ITicketLockService
{
    Task<bool> TryAcquireAsync(int ticketId, Guid bookingId, TimeSpan duration);
    Task ReleaseAsync(int ticketId, Guid bookingId);
    Task<HashSet<int>> GetHeldTicketIdsAsync(IReadOnlyList<int> ticketIds);
}
