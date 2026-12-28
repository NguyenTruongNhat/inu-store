using AutoMapper;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Venue;
using INuStore.Domain.Entities.Ticketing;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.UnitOfWork;

namespace INuStore.UseCase.UseCases.V1.VenueService;

public sealed class VenueService(IUnitOfWork unitOfWork, IMapper mapper) : IVenueService
{
    public async Task<Result<Response.GetAllVenuesResponse>> GetAllVenues(CancellationToken cancellationToken = default)
    {
        var venues = await unitOfWork.VenueRepository.GetAllAsync(cancellationToken);
        var venueResponses = mapper.Map<List<Response.VenueResponse>>(venues);
        return Result.Success(new Response.GetAllVenuesResponse(venueResponses));
    }

    public Task<Result> CreateVenue(Command.CreateVenue request, CancellationToken cancellationToken = default)
    {
        var venue = new Venue
        {
            Name = request.Name.Trim(),
            City = request.City.Trim(),
            Address = request.Address.Trim(),
            Seats = CreateSeats(request.RowCount, request.SeatsPerRow)
        };

        // TransactionMiddleware saves and commits after the request succeeds.
        unitOfWork.VenueRepository.Add(venue);
        return Task.FromResult(Result.Success());
    }

    private static List<Seat> CreateSeats(int rowCount, int seatsPerRow)
    {
        var seats = new List<Seat>();
        for (var rowIndex = 0; rowIndex < rowCount; rowIndex++)
        {
            var rowName = ((char)('A' + rowIndex)).ToString();
            for (var number = 1; number <= seatsPerRow; number++)
            {
                seats.Add(new Seat { Row = rowName, Number = number });
            }
        }

        return seats;
    }
}
