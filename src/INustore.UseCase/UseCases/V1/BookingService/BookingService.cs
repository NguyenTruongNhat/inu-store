using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Booking;
using INuStore.Domain.Entities.Ticketing;
using INuStore.Domain.Enums;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Abstractions.Caching;
using INuStore.UseCase.Abstractions.Security;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.UnitOfWork;
using INuStore.UseCase.Exceptions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace INuStore.UseCase.UseCases.V1.BookingService;

public sealed class BookingService(IUnitOfWork unitOfWork, ICurrentUser currentUser, ITicketLockService ticketLockService,
    IOptions<TicketingOptions> ticketingOptions) : IBookingService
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

    public async Task<Result<PagedResult<Response.MyBookingResponse>>> GetMyBookings(Query.GetMyBookings request, CancellationToken cancellationToken = default)
    {
        var userId = GetUserId();
        var utcNow = DateTime.UtcNow;
        var payments = unitOfWork.PaymentRepository.FindAll();

        // A booking that needs a refund stays visible after it expires, so the customer does not lose track of the money.
        var bookings = unitOfWork.BookingRepository.FindAll(booking => booking.UserId == userId
            && (booking.Status == BookingStatus.Confirmed
                || booking.Status == BookingStatus.Pending && booking.ExpiresAtUtc > utcNow
                || payments.Any(payment => payment.BookingId == booking.Id && payment.Status == PaymentStatus.RefundRequired)));

        var totalCount = await bookings.CountAsync(cancellationToken);
        var rows = await bookings
            .OrderByDescending(booking => booking.CreatedAtUtc)
            .ThenBy(booking => booking.Id)
            .Skip((request.PageIndex - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(booking => new
            {
                booking.Id,
                booking.TicketId,
                booking.Ticket.EventId,
                EventName = booking.Ticket.Event.Name,
                booking.Ticket.Event.StartsAtUtc,
                VenueName = booking.Ticket.Event.Venue.Name,
                booking.Ticket.Seat.Row,
                booking.Ticket.Seat.Number,
                booking.Amount,
                booking.Status,
                booking.ExpiresAtUtc,
                PaymentAttempts = payments
                    .Where(payment => payment.BookingId == booking.Id)
                    .Select(payment => payment.Status)
                    .ToList()
            })
            .ToListAsync(cancellationToken);

        var items = rows
            .Select(row => new Response.MyBookingResponse(
                row.Id,
                row.TicketId,
                row.EventId,
                row.EventName,
                AsUtc(row.StartsAtUtc),
                row.VenueName,
                $"{row.Row}{row.Number}",
                row.Amount,
                BookingDisplayStatus.Get(row.Status, row.ExpiresAtUtc, utcNow),
                AsUtc(row.ExpiresAtUtc),
                PaymentDisplayStatus.Get(row.PaymentAttempts)))
            .ToList();

        return Result.Success(PagedResult<Response.MyBookingResponse>.Create(items, request.PageIndex, request.PageSize, totalCount));
    }

    public async Task<Result<Response.ReserveTicketResponse>> ReserveTicket(Command.ReserveTicket request, CancellationToken cancellationToken = default)
    {
        var userId = GetUserId();
        var bookingId = Guid.CreateVersion7();
        var holdDuration = TimeSpan.FromMinutes(ticketingOptions.Value.HoldMinutes);

        // Calculated before taking the lock, so the booking never outlives it.
        var expiresAtUtc = DateTime.UtcNow.Add(holdDuration);

        if (!await ticketLockService.TryAcquireAsync(request.TicketId, bookingId, holdDuration))
        {
            throw new TicketingException.TicketHeldException();
        }

        try
        {
            var price = await GetPriceOfReservableTicketAsync(request.TicketId, cancellationToken);

            unitOfWork.BookingRepository.Add(new Booking
            {
                Id = bookingId,
                TicketId = request.TicketId,
                UserId = userId,
                Amount = price,
                ExpiresAtUtc = expiresAtUtc
            });

            // Save here, not in TransactionMiddleware, so a failed insert also releases the lock.
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            await ticketLockService.ReleaseAsync(request.TicketId, bookingId);
            throw;
        }

        return Result.Success(new Response.ReserveTicketResponse(bookingId, expiresAtUtc));
    }

    public async Task<Result> CancelBooking(Command.CancelBooking request, CancellationToken cancellationToken = default)
    {
        var userId = GetUserId();
        var booking = await unitOfWork.BookingRepository.FindByIdAsync(request.BookingId, cancellationToken);

        // Return 404 for another user's booking, so its existence is not revealed.
        if (booking is null || booking.UserId != userId)
        {
            throw new TicketingException.BookingNotFoundException(request.BookingId);
        }

        await CancelPendingBookingAsync(booking, cancellationToken);
        return Result.Success();
    }

    public async Task<Result> CancelBookingAsAdmin(Command.CancelBookingAsAdmin request, CancellationToken cancellationToken = default)
    {
        var booking = await unitOfWork.BookingRepository.FindByIdAsync(request.BookingId, cancellationToken)
            ?? throw new TicketingException.BookingNotFoundException(request.BookingId);

        await CancelPendingBookingAsync(booking, cancellationToken);
        return Result.Success();
    }

    private async Task CancelPendingBookingAsync(Booking booking, CancellationToken cancellationToken)
    {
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

        // Save first: if someone else changed the booking, the conflict is thrown before the lock is released.
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await ticketLockService.ReleaseAsync(booking.TicketId, booking.Id);
    }

    private async Task<decimal> GetPriceOfReservableTicketAsync(int ticketId, CancellationToken cancellationToken)
    {
        var ticket = await unitOfWork.TicketRepository.FindAll(ticket => ticket.Id == ticketId)
            .Select(ticket => new { ticket.Price, ticket.Status, ticket.Event.StartsAtUtc })
            .SingleOrDefaultAsync(cancellationToken)
            ?? throw new TicketingException.TicketNotFoundException(ticketId);

        if (ticket.Status == TicketStatus.Booked)
        {
            throw new TicketingException.TicketSoldException();
        }

        if (ticket.StartsAtUtc <= DateTime.UtcNow)
        {
            throw new TicketingException.EventAlreadyStartedException();
        }

        return ticket.Price;
    }

    private int GetUserId() => currentUser.UserId ?? throw new InvalidTokenException();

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
