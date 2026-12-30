namespace INuStore.Contract.Service.V1.Ticket;

public static class Response
{
    public sealed record TicketResponse(int Id, int EventId, string EventName, string Seat, decimal Price, string Status);
}
