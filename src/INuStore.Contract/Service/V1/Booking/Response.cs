namespace INuStore.Contract.Service.V1.Booking;

public static class Response
{
    public sealed record BookingResponse(Guid Id, string UserName, int EventId, string EventName, string Seat,
        decimal Amount, string Status, DateTime? CreatedAtUtc, DateTime ExpiresAtUtc);

    public sealed record ReserveTicketResponse(Guid BookingId, DateTime ExpiresAtUtc);

    public sealed record MyBookingResponse(Guid Id, int TicketId, int EventId, string EventName, DateTime StartsAtUtc,
        string VenueName, string Seat, decimal Amount, string Status, DateTime ExpiresAtUtc, string? PaymentStatus);
}
