using INuStore.Domain.Entities.Ticketing;
using INuStore.UseCase.Abstractions.Repositories;
using Microsoft.EntityFrameworkCore;

namespace INuStore.Infrastructure.Repositories;

public sealed class PerformerRepository(ApplicationDbContext context)
    : RepositoryBase<Performer, int>(context), IPerformerRepository
{
    public Task<List<Performer>> GetAllAsync(CancellationToken cancellationToken = default)
        => FindAll()
            .OrderBy(performer => performer.Name)
            .ToListAsync(cancellationToken);
}
