using INuStore.Domain.Enums;

namespace INuStore.UseCase.UseCases.V1.EventService;

// Customers see "Sold" where the admin pages show "Booked".
internal static class SeatMapStatus
{
    public const string Available = nameof(TicketStatus.Available);
    public const string Held = "Held";
    public const string Sold = "Sold";

    public static string Get(TicketStatus status, bool isHeld)
    {
        // A sold ticket can still have a lock that has not expired yet.
        if (status == TicketStatus.Booked)
        {
            return Sold;
        }

        return isHeld ? Held : Available;
    }
}
