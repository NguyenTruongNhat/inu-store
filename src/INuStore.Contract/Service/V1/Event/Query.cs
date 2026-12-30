using INuStore.Contract.Abstractions.Share;

namespace INuStore.Contract.Service.V1.Event;

public static class Query
{
    public sealed record SearchEvents(
        string? Term = null,
        string? City = null,
        string? Category = null,
        DateTime? From = null,
        DateTime? To = null,
        int PageIndex = PagedResult<Response.EventSummary>.DefaultPageIndex,
        int PageSize = PagedResult<Response.EventSummary>.DefaultPageSize);

    public sealed record GetEventById(int EventId);

    public sealed record GetSeatMap(int EventId);
}
