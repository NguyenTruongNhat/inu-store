using INuStore.Domain.Entities.Ticketing;
using INuStore.UseCase.Abstractions.Repositories;

namespace INuStore.Infrastructure.Repositories;

public sealed class EventRepository(ApplicationDbContext context)
    : RepositoryBase<Event, int>(context), IEventRepository
{
}
