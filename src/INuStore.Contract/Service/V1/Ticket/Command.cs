namespace INuStore.Contract.Service.V1.Ticket;

public static class Command
{
    public sealed record UpdateTicketPrice(int TicketId, decimal Price);
}
