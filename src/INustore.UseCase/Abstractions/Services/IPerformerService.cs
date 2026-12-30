using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Performer;

namespace INuStore.UseCase.Abstractions.Services;

public interface IPerformerService
{
    Task<Result<Response.GetAllPerformersResponse>> GetAllPerformers(CancellationToken cancellationToken = default);
    Task<Result> CreatePerformer(Command.CreatePerformer request, CancellationToken cancellationToken = default);
}
