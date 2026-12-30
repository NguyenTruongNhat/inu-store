using INuStore.Domain.Entities.Ticketing;

namespace INuStore.UseCase.Abstractions.Repositories;

public interface IBookingRepository : IRepositoryBase<Booking, Guid>
{
    IQueryable<Booking> FindActiveHolds(DateTime utcNow);
    Task<bool> HasPendingPaymentAsync(Guid bookingId, CancellationToken cancellationToken = default);
}
