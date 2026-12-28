using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Event;
using INuStore.Domain.Entities.Ticketing;
using INuStore.Domain.Enums;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.UnitOfWork;

namespace INuStore.UseCase.UseCases.V1.EventService;

public sealed class EventService(IUnitOfWork unitOfWork) : IEventService
{
    public async Task<Result> CreateEvent(Command.CreateEvent request, CancellationToken cancellationToken = default)
    {
        var venue = await unitOfWork.VenueRepository
            .FindByIdAsync(request.VenueId, cancellationToken, venue => venue.Seats)
            ?? throw new TicketingException.VenueNotFoundException(request.VenueId);

        _ = await unitOfWork.PerformerRepository.FindByIdAsync(request.PerformerId, cancellationToken)
            ?? throw new TicketingException.PerformerNotFoundException(request.PerformerId);

        var newEvent = new Event
        {
            VenueId = venue.Id,
            PerformerId = request.PerformerId,
            Name = request.Name.Trim(),
            Description = request.Description,
            Category = EventCategory.FromName(request.Category, ignoreCase: true),
            StartsAtUtc = request.StartsAtUtc,
            Tickets = venue.Seats.Select(seat => new Ticket { SeatId = seat.Id, Price = request.Price }).ToList()
        };

        unitOfWork.EventRepository.Add(newEvent);
        return Result.Success();
    }
}
