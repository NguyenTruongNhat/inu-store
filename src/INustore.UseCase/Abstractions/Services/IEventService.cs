using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Event;

namespace INuStore.UseCase.Abstractions.Services;

public interface IEventService
{
    Task<Result<Response.GetAllEventsResponse>> GetAllEvents(CancellationToken cancellationToken = default);
    Task<Result<PagedResult<Response.EventSummary>>> SearchEvents(Query.SearchEvents request, CancellationToken cancellationToken = default);
    Task<Result<Response.GetEventByIdResponse>> GetEventById(Query.GetEventById request, CancellationToken cancellationToken = default);
    Task<Result<Response.GetSeatMapResponse>> GetSeatMap(Query.GetSeatMap request, CancellationToken cancellationToken = default);
    Task<Result> CreateEvent(Command.CreateEvent request, CancellationToken cancellationToken = default);
    Task<Result> UpdateEvent(Command.UpdateEvent request, CancellationToken cancellationToken = default);
    Task<Result> DeleteEvent(Command.DeleteEvent request, CancellationToken cancellationToken = default);
}
