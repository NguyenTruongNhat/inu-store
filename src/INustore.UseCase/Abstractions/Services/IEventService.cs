using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Event;

namespace INuStore.UseCase.Abstractions.Services;

public interface IEventService
{
    Task<Result> CreateEvent(Command.CreateEvent request, CancellationToken cancellationToken = default);
}
