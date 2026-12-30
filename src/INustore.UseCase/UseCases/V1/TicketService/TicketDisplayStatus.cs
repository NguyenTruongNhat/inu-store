using INuStore.Domain.Enums;

namespace INuStore.UseCase.UseCases.V1.TicketService;

// "Held" is calculated from active bookings when reading and is never stored.
internal static class TicketDisplayStatus
{
    public const string Available = nameof(TicketStatus.Available);
    public const string Booked = nameof(TicketStatus.Booked);
    public const string Held = "Held";

    public static readonly string[] All = [Available, Held, Booked];

    public static string Get(TicketStatus status, bool isHeld)
    {
        if (status == TicketStatus.Booked)
        {
            return Booked;
        }

        return isHeld ? Held : Available;
    }
}
