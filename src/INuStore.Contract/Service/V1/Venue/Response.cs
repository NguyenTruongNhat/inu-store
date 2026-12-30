namespace INuStore.Contract.Service.V1.Venue;

public static class Response
{
    public sealed record VenueResponse(int Id, string Name, string City, string Address, int SeatCount);

    public sealed record GetAllVenuesResponse(List<VenueResponse> Venues);

    public sealed record SeatResponse(int Id, string Row, int Number);

    public sealed record VenueDetail(int Id, string Name, string City, string Address, int SeatCount, List<SeatResponse> Seats);

    public sealed record GetVenueByIdResponse(VenueDetail Venue);
}
