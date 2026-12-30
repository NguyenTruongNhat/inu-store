namespace INuStore.Contract.Service.V1.Event;

public static class Response
{
    public sealed record EventResponse(int Id, int VenueId, string VenueName, int PerformerId, string PerformerName,
        string Name, string? Description, string Category, DateTime StartsAtUtc, int TicketCount, int BookedCount);

    public sealed record GetAllEventsResponse(List<EventResponse> Events);
}
