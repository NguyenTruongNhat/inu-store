using INuStore.Contract.Abstractions.Share;

namespace INuStore.Contract.Service.V1.Ticket;

public static class Query
{
    public sealed record GetTickets(
        int? EventId = null,
        string? Status = null,
        string? Seat = null,
        int PageIndex = PagedResult<Response.TicketResponse>.DefaultPageIndex,
        int PageSize = PagedResult<Response.TicketResponse>.DefaultPageSize);
}
