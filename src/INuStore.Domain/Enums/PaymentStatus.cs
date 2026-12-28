using Ardalis.SmartEnum;

namespace INuStore.Domain.Enums;

public sealed class PaymentStatus : SmartEnum<PaymentStatus>
{
    public static readonly PaymentStatus Pending = new(nameof(Pending), 0);
    public static readonly PaymentStatus Succeeded = new(nameof(Succeeded), 1);
    public static readonly PaymentStatus Failed = new(nameof(Failed), 2);
    public static readonly PaymentStatus RefundRequired = new(nameof(RefundRequired), 3);

    private PaymentStatus(string name, int value) : base(name, value)
    {
    }
}
