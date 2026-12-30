using INuStore.Domain.Enums;

namespace INuStore.UseCase.UseCases.V1.EventService;

// Customers see "Sold" where the admin pages show "Booked".
internal static class SeatMapStatus
{
    public const string Available = nameof(TicketStatus.Available);
    public const string Sold = "Sold";

    public static string Get(TicketStatus status) => status == TicketStatus.Booked ? Sold : Available;
}
