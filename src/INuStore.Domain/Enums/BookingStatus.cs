using Ardalis.SmartEnum;

namespace INuStore.Domain.Enums;

public sealed class BookingStatus : SmartEnum<BookingStatus>
{
    public static readonly BookingStatus Pending = new(nameof(Pending), 0);
    public static readonly BookingStatus Confirmed = new(nameof(Confirmed), 1);
    public static readonly BookingStatus Cancelled = new(nameof(Cancelled), 2);

    private BookingStatus(string name, int value) : base(name, value)
    {
    }
}
