using AutoMapper;
using AutoMapper.QueryableExtensions;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Venue;
using INuStore.Domain.Entities.Ticketing;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Abstractions.Caching;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.UnitOfWork;
using INuStore.UseCase.UseCases.V1.EventService;
using Microsoft.EntityFrameworkCore;

namespace INuStore.UseCase.UseCases.V1.VenueService;

public sealed class VenueService(IUnitOfWork unitOfWork, IMapper mapper, ICacheService cacheService) : IVenueService
{
    public async Task<Result<Response.GetAllVenuesResponse>> GetAllVenues(CancellationToken cancellationToken = default)
    {
        var venues = await unitOfWork.VenueRepository.FindAll()
            .OrderBy(venue => venue.Name)
            .ProjectTo<Response.VenueResponse>(mapper.ConfigurationProvider)
            .ToListAsync(cancellationToken);

        return Result.Success(new Response.GetAllVenuesResponse(venues));
    }

    public async Task<Result<Response.GetVenueByIdResponse>> GetVenueById(Query.GetVenueById request, CancellationToken cancellationToken = default)
    {
        var venue = await unitOfWork.VenueRepository.FindAll(venue => venue.Id == request.VenueId)
            .ProjectTo<Response.VenueDetail>(mapper.ConfigurationProvider)
            .SingleOrDefaultAsync(cancellationToken)
            ?? throw new TicketingException.VenueNotFoundException(request.VenueId);

        return Result.Success(new Response.GetVenueByIdResponse(venue));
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

    public async Task<Result> UpdateVenue(Command.UpdateVenue request, CancellationToken cancellationToken = default)
    {
        var venue = await unitOfWork.VenueRepository.FindByIdAsync(request.VenueId, cancellationToken)
            ?? throw new TicketingException.VenueNotFoundException(request.VenueId);

        venue.Name = request.Name.Trim();
        venue.City = request.City.Trim();
        venue.Address = request.Address.Trim();

        await RemoveCachedEventsAsync(venue.Id, cancellationToken);
        return Result.Success();
    }

    public async Task<Result> DeleteVenue(Command.DeleteVenue request, CancellationToken cancellationToken = default)
    {
        var venue = await unitOfWork.VenueRepository
            .FindByIdAsync(request.VenueId, cancellationToken, venue => venue.Seats)
            ?? throw new TicketingException.VenueNotFoundException(request.VenueId);

        var hasEvents = await unitOfWork.EventRepository
            .FindAll(@event => @event.VenueId == venue.Id)
            .AnyAsync(cancellationToken);
        if (hasEvents)
        {
            throw new TicketingException.VenueHasEventsException();
        }

        // The foreign key does not cascade, so the seats are removed explicitly.
        unitOfWork.VenueRepository.RemoveSeats(venue.Seats);
        unitOfWork.VenueRepository.Remove(venue);
        return Result.Success();
    }

    // Cached event details include the venue's name, city and address.
    private async Task RemoveCachedEventsAsync(int venueId, CancellationToken cancellationToken)
    {
        var eventIds = await unitOfWork.EventRepository.FindAll(@event => @event.VenueId == venueId)
            .Select(@event => @event.Id)
            .ToListAsync(cancellationToken);

        foreach (var eventId in eventIds)
        {
            await cacheService.RemoveAsync(EventCacheKeys.GetDetailKey(eventId), cancellationToken);
        }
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
