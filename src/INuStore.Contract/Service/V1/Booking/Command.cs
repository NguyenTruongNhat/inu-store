namespace INuStore.Contract.Service.V1.Booking;

public static class Command
{
    public sealed record CancelBookingAsAdmin(Guid BookingId);
}
