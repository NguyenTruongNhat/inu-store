using INuStore.Domain.Entities.Ticketing;
using INuStore.Domain.Enums;
using INuStore.UseCase.Abstractions.Repositories;
using Microsoft.EntityFrameworkCore;

namespace INuStore.Infrastructure.Repositories;

public sealed class TicketRepository(ApplicationDbContext context)
    : RepositoryBase<Ticket, int>(context), ITicketRepository
{
    private readonly ApplicationDbContext _context = context;

    // The status check and the update are one SQL statement, so only one booking can take the ticket.
    public async Task<bool> TryMarkBookedAsync(int ticketId, CancellationToken cancellationToken = default)
    {
        var affectedRows = await _context.Tickets
            .Where(ticket => ticket.Id == ticketId && ticket.Status == TicketStatus.Available)
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(ticket => ticket.Status, TicketStatus.Booked), cancellationToken);

        return affectedRows == 1;
    }
}
