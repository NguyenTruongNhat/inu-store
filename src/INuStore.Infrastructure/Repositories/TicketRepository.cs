using INuStore.Domain.Entities.Ticketing;
using INuStore.UseCase.Abstractions.Repositories;

namespace INuStore.Infrastructure.Repositories;

public sealed class TicketRepository(ApplicationDbContext context)
    : RepositoryBase<Ticket, int>(context), ITicketRepository
{
}
