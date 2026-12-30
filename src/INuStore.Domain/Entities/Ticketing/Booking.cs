using INuStore.Domain.Entities.Auditing;
using INuStore.Domain.Enums;

namespace INuStore.Domain.Entities.Ticketing;

public class Booking : DomainEntity<Guid>, IAuditable
{
    public int TicketId { get; set; }
    public int UserId { get; set; }
    public decimal Amount { get; set; }
    public BookingStatus Status { get; set; } = BookingStatus.Pending;
    public DateTime ExpiresAtUtc { get; set; }
    public byte[] RowVersion { get; set; } = [];
    public int? CreatedByUserId { get; set; }
    public DateTime? CreatedAtUtc { get; set; }
    public int? UpdatedByUserId { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }
    public Ticket Ticket { get; set; } = null!;
}
