using AutoMapper;
using INuStore.Contract.Service.V1.Performer;
using INuStore.Domain.Entities.Ticketing;

namespace INuStore.UseCase.Mappings;

public sealed class PerformerProfile : Profile
{
    public PerformerProfile()
    {
        CreateMap<Performer, Response.PerformerResponse>();
    }
}
