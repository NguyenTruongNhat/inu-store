using INuStore.Domain.Enums;

namespace INuStore.Domain.Entities.Ticketing;

public class Ticket : DomainEntity<int>
{
    public int EventId { get; set; }
    public int SeatId { get; set; }
    public decimal Price { get; set; }
    public TicketStatus Status { get; set; } = TicketStatus.Available;
    public Event Event { get; set; } = null!;
    public Seat Seat { get; set; } = null!;
}
