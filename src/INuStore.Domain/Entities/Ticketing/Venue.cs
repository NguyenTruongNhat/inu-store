using INuStore.Domain.Entities.Auditing;

namespace INuStore.Domain.Entities.Ticketing;

public class Venue : DomainEntity<int>, IAuditable
{
    public string Name { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public int? CreatedByUserId { get; set; }
    public DateTime? CreatedAtUtc { get; set; }
    public int? UpdatedByUserId { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }
    public List<Seat> Seats { get; set; } = new List<Seat>();
}
