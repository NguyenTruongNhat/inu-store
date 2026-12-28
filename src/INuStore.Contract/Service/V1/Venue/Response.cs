namespace INuStore.Contract.Service.V1.Venue;

public static class Response
{
    public sealed record VenueResponse(int Id, string Name, string City, string Address);

    public sealed record GetAllVenuesResponse(List<VenueResponse> Venues);
}
