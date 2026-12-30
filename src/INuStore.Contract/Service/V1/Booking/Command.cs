namespace INuStore.Contract.Service.V1.Booking;

public static class Command
{
    public sealed record CancelBookingAsAdmin(Guid BookingId);

    public sealed record ReserveTicket(int TicketId);

    public sealed record CancelBooking(Guid BookingId);
}
