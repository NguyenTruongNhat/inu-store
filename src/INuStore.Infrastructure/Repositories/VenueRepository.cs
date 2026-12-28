using INuStore.Domain.Entities.Ticketing;
using INuStore.UseCase.Abstractions.Repositories;
using Microsoft.EntityFrameworkCore;

namespace INuStore.Infrastructure.Repositories;

public sealed class VenueRepository(ApplicationDbContext context)
    : RepositoryBase<Venue, int>(context), IVenueRepository
{
    public Task<List<Venue>> GetAllAsync(CancellationToken cancellationToken = default)
        => FindAll()
            .OrderBy(venue => venue.Name)
            .ToListAsync(cancellationToken);
}
