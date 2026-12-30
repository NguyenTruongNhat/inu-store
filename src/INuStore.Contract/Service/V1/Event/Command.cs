namespace INuStore.Contract.Service.V1.Event;

public static class Command
{
    public sealed record CreateEvent(int VenueId, int PerformerId, string Name, string? Description,
        string Category, DateTime StartsAtUtc, decimal Price);

    public sealed record UpdateEvent(int EventId, int PerformerId, string Name, string? Description,
        string Category, DateTime StartsAtUtc);

    public sealed record DeleteEvent(int EventId);
}
