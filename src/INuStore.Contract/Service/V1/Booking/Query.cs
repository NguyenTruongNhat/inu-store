using INuStore.Contract.Abstractions.Share;

namespace INuStore.Contract.Service.V1.Booking;

public static class Query
{
    public sealed record GetBookings(
        int? EventId = null,
        string? Status = null,
        string? Search = null,
        int PageIndex = PagedResult<Response.BookingResponse>.DefaultPageIndex,
        int PageSize = PagedResult<Response.BookingResponse>.DefaultPageSize);

    public sealed record GetMyBookings(
        int PageIndex = PagedResult<Response.MyBookingResponse>.DefaultPageIndex,
        int PageSize = PagedResult<Response.MyBookingResponse>.DefaultPageSize);
}
