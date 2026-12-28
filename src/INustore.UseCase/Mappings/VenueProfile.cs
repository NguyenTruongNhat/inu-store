using AutoMapper;
using INuStore.Contract.Service.V1.Venue;
using INuStore.Domain.Entities.Ticketing;

namespace INuStore.UseCase.Mappings;

public sealed class VenueProfile : Profile
{
    public VenueProfile()
    {
        CreateMap<Venue, Response.VenueResponse>();
    }
}
