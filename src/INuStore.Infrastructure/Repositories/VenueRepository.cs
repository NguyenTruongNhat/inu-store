using INuStore.Domain.Entities.Ticketing;
using INuStore.UseCase.Abstractions.Repositories;

namespace INuStore.Infrastructure.Repositories;

public sealed class VenueRepository(ApplicationDbContext context)
    : RepositoryBase<Venue, int>(context), IVenueRepository
{
    private readonly ApplicationDbContext _context = context;

    public void RemoveSeats(List<Seat> seats)
        => _context.Seats.RemoveRange(seats);
}
