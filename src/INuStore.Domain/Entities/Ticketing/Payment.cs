using INuStore.Domain.Enums;

namespace INuStore.Domain.Entities.Ticketing;

public class Payment : DomainEntity<Guid>
{
    public Guid BookingId { get; set; }
    public decimal Amount { get; set; }
    public PaymentStatus Status { get; set; } = PaymentStatus.Pending;
    public string? ProviderPaymentId { get; set; }
    public byte[] RowVersion { get; set; } = [];
    public Booking Booking { get; set; } = null!;
}
