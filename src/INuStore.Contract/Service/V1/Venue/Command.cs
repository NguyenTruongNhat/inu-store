namespace INuStore.Contract.Service.V1.Venue;

public static class Command
{
    public sealed record CreateVenue(string Name, string City, string Address, int RowCount, int SeatsPerRow);
}
