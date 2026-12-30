using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Venue;

namespace INuStore.UseCase.Abstractions.Services;

public interface IVenueService
{
    Task<Result<Response.GetAllVenuesResponse>> GetAllVenues(CancellationToken cancellationToken = default);
    Task<Result<Response.GetVenueByIdResponse>> GetVenueById(Query.GetVenueById request, CancellationToken cancellationToken = default);
    Task<Result> CreateVenue(Command.CreateVenue request, CancellationToken cancellationToken = default);
    Task<Result> UpdateVenue(Command.UpdateVenue request, CancellationToken cancellationToken = default);
    Task<Result> DeleteVenue(Command.DeleteVenue request, CancellationToken cancellationToken = default);
}
