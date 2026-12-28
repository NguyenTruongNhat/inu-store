using INuStore.Domain.Entities.Auditing;

namespace INuStore.Domain.Entities.Ticketing;

public class Performer : DomainEntity<int>, IAuditable
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int? CreatedByUserId { get; set; }
    public DateTime? CreatedAtUtc { get; set; }
    public int? UpdatedByUserId { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }
}
