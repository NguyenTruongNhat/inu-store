using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Booking;

namespace INuStore.UseCase.Abstractions.Services;

public interface IBookingService
{
    Task<Result<PagedResult<Response.BookingResponse>>> GetBookings(Query.GetBookings request, CancellationToken cancellationToken = default);
    Task<Result<PagedResult<Response.MyBookingResponse>>> GetMyBookings(Query.GetMyBookings request, CancellationToken cancellationToken = default);
    Task<Result<Response.ReserveTicketResponse>> ReserveTicket(Command.ReserveTicket request, CancellationToken cancellationToken = default);
    Task<Result> CancelBooking(Command.CancelBooking request, CancellationToken cancellationToken = default);
    Task<Result> CancelBookingAsAdmin(Command.CancelBookingAsAdmin request, CancellationToken cancellationToken = default);
}
