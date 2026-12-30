namespace INuStore.Contract.Service.V1.Event;

public static class Response
{
    public sealed record EventResponse(int Id, int VenueId, string VenueName, int PerformerId, string PerformerName,
        string Name, string? Description, string Category, DateTime StartsAtUtc, int TicketCount, int BookedCount);

    public sealed record GetAllEventsResponse(List<EventResponse> Events);

    public sealed record EventSummary(int Id, string Name, string Category, DateTime StartsAtUtc, string VenueName,
        string City, string PerformerName, decimal? MinPrice);

    public sealed record EventVenue(int Id, string Name, string City, string Address);

    public sealed record EventPerformer(int Id, string Name, string? Description);

    public sealed record EventDetail(int Id, string Name, string? Description, string Category, DateTime StartsAtUtc,
        EventVenue Venue, EventPerformer Performer);

    public sealed record GetEventByIdResponse(EventDetail Event);

    public sealed record SeatMapSeat(int TicketId, string Row, int Number, decimal Price, string Status);

    public sealed record GetSeatMapResponse(int EventId, List<SeatMapSeat> Seats);
}
