using INuStore.Domain.Entities.Ticketing;

namespace INuStore.UseCase.Abstractions.Repositories;

public interface ITicketRepository : IRepositoryBase<Ticket, int>
{
    Task<bool> TryMarkBookedAsync(int ticketId, CancellationToken cancellationToken = default);
}
