using INuStore.Domain.Entities.Ticketing;

namespace INuStore.UseCase.Abstractions.Repositories;

public interface IPerformerRepository : IRepositoryBase<Performer, int>
{
    Task<List<Performer>> GetAllAsync(CancellationToken cancellationToken = default);
}
