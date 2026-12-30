using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Event;
using INuStore.Domain.Entities.Ticketing;
using INuStore.Domain.Enums;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.UnitOfWork;
using Microsoft.EntityFrameworkCore;

namespace INuStore.UseCase.UseCases.V1.EventService;

public sealed class EventService(IUnitOfWork unitOfWork) : IEventService
{
    public async Task<Result<Response.GetAllEventsResponse>> GetAllEvents(CancellationToken cancellationToken = default)
    {
        var events = await unitOfWork.EventRepository.FindAll()
            .OrderBy(@event => @event.StartsAtUtc)
            .ThenBy(@event => @event.Id)
            .Select(@event => new Response.EventResponse(
                @event.Id,
                @event.VenueId,
                @event.Venue.Name,
                @event.PerformerId,
                @event.Performer.Name,
                @event.Name,
                @event.Description,
                @event.Category.Name,
                DateTime.SpecifyKind(@event.StartsAtUtc, DateTimeKind.Utc),
                @event.Tickets.Count,
                @event.Tickets.Count(ticket => ticket.Status == TicketStatus.Booked)))
            .ToListAsync(cancellationToken);

        return Result.Success(new Response.GetAllEventsResponse(events));
    }

    public async Task<Result> CreateEvent(Command.CreateEvent request, CancellationToken cancellationToken = default)
    {
        var venue = await unitOfWork.VenueRepository
            .FindByIdAsync(request.VenueId, cancellationToken, venue => venue.Seats)
            ?? throw new TicketingException.VenueNotFoundException(request.VenueId);

        await EnsurePerformerExistsAsync(request.PerformerId, cancellationToken);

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

    public async Task<Result> UpdateEvent(Command.UpdateEvent request, CancellationToken cancellationToken = default)
    {
        var existingEvent = await unitOfWork.EventRepository.FindByIdAsync(request.EventId, cancellationToken)
            ?? throw new TicketingException.EventNotFoundException(request.EventId);

        // An event that has already started can still be edited if its start time stays the same.
        var startTimeChanged = request.StartsAtUtc != existingEvent.StartsAtUtc;
        if (startTimeChanged && request.StartsAtUtc <= DateTime.UtcNow)
        {
            throw new TicketingException.EventStartInPastException();
        }

        await EnsurePerformerExistsAsync(request.PerformerId, cancellationToken);

        existingEvent.PerformerId = request.PerformerId;
        existingEvent.Name = request.Name.Trim();
        existingEvent.Description = request.Description;
        existingEvent.Category = EventCategory.FromName(request.Category, ignoreCase: true);
        existingEvent.StartsAtUtc = request.StartsAtUtc;
        return Result.Success();
    }

    public async Task<Result> DeleteEvent(Command.DeleteEvent request, CancellationToken cancellationToken = default)
    {
        var existingEvent = await unitOfWork.EventRepository
            .FindByIdAsync(request.EventId, cancellationToken, @event => @event.Tickets)
            ?? throw new TicketingException.EventNotFoundException(request.EventId);

        var hasBookings = await unitOfWork.BookingRepository
            .FindAll(booking => booking.Ticket.EventId == existingEvent.Id)
            .AnyAsync(cancellationToken);
        if (hasBookings)
        {
            throw new TicketingException.EventHasBookingsException();
        }

        // The foreign key does not cascade, so the tickets are removed explicitly.
        unitOfWork.TicketRepository.RemoveMultiple(existingEvent.Tickets);
        unitOfWork.EventRepository.Remove(existingEvent);
        return Result.Success();
    }

    private async Task EnsurePerformerExistsAsync(int performerId, CancellationToken cancellationToken)
    {
        _ = await unitOfWork.PerformerRepository.FindByIdAsync(performerId, cancellationToken)
            ?? throw new TicketingException.PerformerNotFoundException(performerId);
    }
}
