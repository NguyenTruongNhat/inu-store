using INuStore.Domain.Entities.Ticketing;

namespace INuStore.UseCase.Abstractions.Repositories;

public interface IVenueRepository : IRepositoryBase<Venue, int>
{
    Task<List<Venue>> GetAllAsync(CancellationToken cancellationToken = default);
}
