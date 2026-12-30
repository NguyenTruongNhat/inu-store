using INuStore.Domain.Entities.Ticketing;
using INuStore.Domain.Enums;
using INuStore.UseCase.Abstractions.Repositories;
using Microsoft.EntityFrameworkCore;

namespace INuStore.Infrastructure.Repositories;

public sealed class BookingRepository(ApplicationDbContext context)
    : RepositoryBase<Booking, Guid>(context), IBookingRepository
{
    private readonly ApplicationDbContext _context = context;

    public IQueryable<Booking> FindActiveHolds(DateTime utcNow)
        => FindAll(booking => booking.Status == BookingStatus.Pending && booking.ExpiresAtUtc > utcNow);

    public Task<bool> HasPendingPaymentAsync(Guid bookingId, CancellationToken cancellationToken = default)
        => _context.Payments.AnyAsync(
            payment => payment.BookingId == bookingId && payment.Status == PaymentStatus.Pending, cancellationToken);
}
