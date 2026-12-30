using AutoMapper;
using INuStore.Contract.Service.V1.Venue;
using INuStore.Domain.Entities.Ticketing;

namespace INuStore.UseCase.Mappings;

public sealed class VenueProfile : Profile
{
    public VenueProfile()
    {
        CreateProjection<Seat, Response.SeatResponse>();

        CreateProjection<Venue, Response.VenueResponse>()
            .ForCtorParam(nameof(Response.VenueResponse.SeatCount), options => options.MapFrom(venue => venue.Seats.Count));

        CreateProjection<Venue, Response.VenueDetail>()
            .ForCtorParam(nameof(Response.VenueDetail.SeatCount), options => options.MapFrom(venue => venue.Seats.Count))
            .ForCtorParam(nameof(Response.VenueDetail.Seats),
                options => options.MapFrom(venue => venue.Seats.OrderBy(seat => seat.Row).ThenBy(seat => seat.Number)));
    }
}
