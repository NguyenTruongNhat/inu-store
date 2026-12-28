using INuStore.Domain.Entities.Auditing;
using INuStore.Domain.Enums;

namespace INuStore.Domain.Entities.Ticketing;

public class Event : DomainEntity<int>, IAuditable
{
    public int VenueId { get; set; }
    public int PerformerId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public EventCategory Category { get; set; } = EventCategory.Other;
    public DateTime StartsAtUtc { get; set; }
    public int? CreatedByUserId { get; set; }
    public DateTime? CreatedAtUtc { get; set; }
    public int? UpdatedByUserId { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }
    public Venue Venue { get; set; } = null!;
    public Performer Performer { get; set; } = null!;
    public List<Ticket> Tickets { get; set; } = new List<Ticket>();
}
