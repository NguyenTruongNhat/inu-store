using System.ComponentModel.DataAnnotations;

namespace INuStore.UseCase.UseCases.V1.BookingService;

public sealed class TicketingOptions
{
    public const string SectionName = "Ticketing";

    [Range(1, 60)]
    public int HoldMinutes { get; init; } = 10;
}
