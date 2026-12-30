using AutoMapper;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Performer;
using INuStore.Domain.Entities.Ticketing;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.UnitOfWork;

namespace INuStore.UseCase.UseCases.V1.PerformerService;

public sealed class PerformerService(IUnitOfWork unitOfWork, IMapper mapper) : IPerformerService
{
    public async Task<Result<Response.GetAllPerformersResponse>> GetAllPerformers(CancellationToken cancellationToken = default)
    {
        var performers = await unitOfWork.PerformerRepository.GetAllAsync(cancellationToken);
        var performerResponses = mapper.Map<List<Response.PerformerResponse>>(performers);
        return Result.Success(new Response.GetAllPerformersResponse(performerResponses));
    }

    public Task<Result> CreatePerformer(Command.CreatePerformer request, CancellationToken cancellationToken = default)
    {
        var performer = new Performer
        {
            Name = request.Name.Trim(),
            Description = request.Description
        };

        unitOfWork.PerformerRepository.Add(performer);
        return Task.FromResult(Result.Success());
    }
}
