using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Event;

namespace INuStore.UseCase.Abstractions.Services;

public interface IEventService
{
    Task<Result<Response.GetAllEventsResponse>> GetAllEvents(CancellationToken cancellationToken = default);
    Task<Result> CreateEvent(Command.CreateEvent request, CancellationToken cancellationToken = default);
    Task<Result> UpdateEvent(Command.UpdateEvent request, CancellationToken cancellationToken = default);
    Task<Result> DeleteEvent(Command.DeleteEvent request, CancellationToken cancellationToken = default);
}
