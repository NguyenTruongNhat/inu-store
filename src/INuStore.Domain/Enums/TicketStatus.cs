using Ardalis.SmartEnum;

namespace INuStore.Domain.Enums;

public sealed class TicketStatus : SmartEnum<TicketStatus>
{
    public static readonly TicketStatus Available = new(nameof(Available), 0);
    public static readonly TicketStatus Booked = new(nameof(Booked), 1);

    private TicketStatus(string name, int value) : base(name, value)
    {
    }
}
