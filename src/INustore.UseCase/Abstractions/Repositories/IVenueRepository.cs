using INuStore.Domain.Entities.Ticketing;

namespace INuStore.UseCase.Abstractions.Repositories;

public interface IVenueRepository : IRepositoryBase<Venue, int>
{
    void RemoveSeats(List<Seat> seats);
}
