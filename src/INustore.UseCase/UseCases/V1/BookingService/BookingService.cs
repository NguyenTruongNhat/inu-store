using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Booking;
using INuStore.Domain.Entities.Ticketing;
using INuStore.Domain.Enums;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.UnitOfWork;
using Microsoft.EntityFrameworkCore;

namespace INuStore.UseCase.UseCases.V1.BookingService;

public sealed class BookingService(IUnitOfWork unitOfWork) : IBookingService
{
    public async Task<Result<PagedResult<Response.BookingResponse>>> GetBookings(Query.GetBookings request, CancellationToken cancellationToken = default)
    {
        var utcNow = DateTime.UtcNow;
        var bookings = FilterByStatus(unitOfWork.BookingRepository.FindAll(), request.Status, utcNow);

        if (request.EventId is int eventId)
        {
            bookings = bookings.Where(booking => booking.Ticket.EventId == eventId);
        }

        var bookingsWithUser = bookings.Join(
            unitOfWork.UserRepository.FindAll(),
            booking => booking.UserId,
            user => user.Id,
            (booking, user) => new { Booking = booking, user.UserName });

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();
            bookingsWithUser = bookingsWithUser.Where(row =>
                row.UserName.Contains(search) || row.Booking.Id.ToString().Contains(search));
        }

        var totalCount = await bookingsWithUser.CountAsync(cancellationToken);
        var rows = await bookingsWithUser
            .OrderByDescending(row => row.Booking.CreatedAtUtc)
            .ThenBy(row => row.Booking.Id)
            .Skip((request.PageIndex - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(row => new
            {
                row.Booking.Id,
                row.UserName,
                row.Booking.Ticket.EventId,
                EventName = row.Booking.Ticket.Event.Name,
                row.Booking.Ticket.Seat.Row,
                row.Booking.Ticket.Seat.Number,
                row.Booking.Amount,
                row.Booking.Status,
                row.Booking.CreatedAtUtc,
                row.Booking.ExpiresAtUtc
            })
            .ToListAsync(cancellationToken);

        var items = rows
            .Select(row => new Response.BookingResponse(
                row.Id,
                row.UserName,
                row.EventId,
                row.EventName,
                $"{row.Row}{row.Number}",
                row.Amount,
                BookingDisplayStatus.Get(row.Status, row.ExpiresAtUtc, utcNow),
                row.CreatedAtUtc.HasValue ? AsUtc(row.CreatedAtUtc.Value) : null,
                AsUtc(row.ExpiresAtUtc)))
            .ToList();

        return Result.Success(PagedResult<Response.BookingResponse>.Create(items, request.PageIndex, request.PageSize, totalCount));
    }

    public async Task<Result> CancelBookingAsAdmin(Command.CancelBookingAsAdmin request, CancellationToken cancellationToken = default)
    {
        var booking = await unitOfWork.BookingRepository.FindByIdAsync(request.BookingId, cancellationToken)
            ?? throw new TicketingException.BookingNotFoundException(request.BookingId);

        if (booking.Status != BookingStatus.Pending)
        {
            throw new TicketingException.BookingNotPendingException();
        }

        if (booking.ExpiresAtUtc <= DateTime.UtcNow)
        {
            throw new TicketingException.BookingExpiredException();
        }

        if (await unitOfWork.BookingRepository.HasPendingPaymentAsync(booking.Id, cancellationToken))
        {
            throw new TicketingException.PaymentInProgressException();
        }

        booking.Status = BookingStatus.Cancelled;
        return Result.Success();
    }

    private static IQueryable<Booking> FilterByStatus(IQueryable<Booking> bookings, string? status, DateTime utcNow)
    {
        if (string.IsNullOrEmpty(status))
        {
            return bookings;
        }

        if (string.Equals(status, BookingDisplayStatus.Expired, StringComparison.OrdinalIgnoreCase))
        {
            return bookings.Where(booking => booking.Status == BookingStatus.Pending && booking.ExpiresAtUtc <= utcNow);
        }

        if (string.Equals(status, BookingDisplayStatus.Pending, StringComparison.OrdinalIgnoreCase))
        {
            return bookings.Where(booking => booking.Status == BookingStatus.Pending && booking.ExpiresAtUtc > utcNow);
        }

        var storedStatus = BookingStatus.FromName(status, ignoreCase: true);
        return bookings.Where(booking => booking.Status == storedStatus);
    }

    private static DateTime AsUtc(DateTime value)
        => DateTime.SpecifyKind(value, DateTimeKind.Utc);
}
