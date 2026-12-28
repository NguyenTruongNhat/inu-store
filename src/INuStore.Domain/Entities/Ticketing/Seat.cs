namespace INuStore.Domain.Entities.Ticketing;

public class Seat : DomainEntity<int>
{
    public int VenueId { get; set; }
    public string Row { get; set; } = string.Empty;
    public int Number { get; set; }
    public Venue Venue { get; set; } = null!;
}
