using Ardalis.SmartEnum;

namespace INuStore.Domain.Enums;

public sealed class EventCategory : SmartEnum<EventCategory>
{
    public static readonly EventCategory Music = new(nameof(Music), 0);
    public static readonly EventCategory Theatre = new(nameof(Theatre), 1);
    public static readonly EventCategory Sports = new(nameof(Sports), 2);
    public static readonly EventCategory Comedy = new(nameof(Comedy), 3);
    public static readonly EventCategory Other = new(nameof(Other), 4);

    private EventCategory(string name, int value) : base(name, value)
    {
    }
}
