using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Event;
using INuStore.Domain.Entities.Ticketing;
using INuStore.Domain.Enums;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Abstractions.Caching;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.UnitOfWork;
using Microsoft.EntityFrameworkCore;

namespace INuStore.UseCase.UseCases.V1.EventService;

public sealed class EventService(IUnitOfWork unitOfWork, ICacheService cacheService, ITicketLockService ticketLockService)
    : IEventService
{
    private static readonly TimeSpan DetailCacheDuration = TimeSpan.FromMinutes(5);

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

    public async Task<Result<PagedResult<Response.EventSummary>>> SearchEvents(Query.SearchEvents request, CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var events = unitOfWork.EventRepository.FindAll(@event => @event.StartsAtUtc > now);

        if (!string.IsNullOrWhiteSpace(request.Term))
        {
            var term = request.Term.Trim();
            events = events.Where(@event => @event.Name.Contains(term) || @event.Performer.Name.Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(request.City))
        {
            var city = request.City.Trim();
            events = events.Where(@event => @event.Venue.City == city);
        }

        if (!string.IsNullOrEmpty(request.Category))
        {
            var category = EventCategory.FromName(request.Category, ignoreCase: true);
            events = events.Where(@event => @event.Category == category);
        }

        if (request.From is DateTime from)
        {
            events = events.Where(@event => @event.StartsAtUtc >= from);
        }

        if (request.To is DateTime to)
        {
            events = events.Where(@event => @event.StartsAtUtc < to);
        }

        var totalCount = await events.CountAsync(cancellationToken);
        var items = await events
            .OrderBy(@event => @event.StartsAtUtc)
            .ThenBy(@event => @event.Id)
            .Skip((request.PageIndex - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(@event => new Response.EventSummary(
                @event.Id,
                @event.Name,
                @event.Category.Name,
                DateTime.SpecifyKind(@event.StartsAtUtc, DateTimeKind.Utc),
                @event.Venue.Name,
                @event.Venue.City,
                @event.Performer.Name,
                @event.Tickets.Min(ticket => (decimal?)ticket.Price)))
            .ToListAsync(cancellationToken);

        return Result.Success(PagedResult<Response.EventSummary>.Create(items, request.PageIndex, request.PageSize, totalCount));
    }

    public async Task<Result<Response.GetEventByIdResponse>> GetEventById(Query.GetEventById request, CancellationToken cancellationToken = default)
    {
        var cacheKey = EventCacheKeys.GetDetailKey(request.EventId);
        var cachedEvent = await cacheService.GetAsync<Response.EventDetail>(cacheKey, cancellationToken);
        if (cachedEvent is not null)
        {
            return Result.Success(new Response.GetEventByIdResponse(cachedEvent));
        }

        var eventDetail = await unitOfWork.EventRepository.FindAll(@event => @event.Id == request.EventId)
            .Select(@event => new Response.EventDetail(
                @event.Id,
                @event.Name,
                @event.Description,
                @event.Category.Name,
                DateTime.SpecifyKind(@event.StartsAtUtc, DateTimeKind.Utc),
                new Response.EventVenue(@event.Venue.Id, @event.Venue.Name, @event.Venue.City, @event.Venue.Address),
                new Response.EventPerformer(@event.Performer.Id, @event.Performer.Name, @event.Performer.Description)))
            .SingleOrDefaultAsync(cancellationToken)
            ?? throw new TicketingException.EventNotFoundException(request.EventId);

        await cacheService.SetAsync(cacheKey, eventDetail, DateTimeOffset.UtcNow.Add(DetailCacheDuration), cancellationToken);
        return Result.Success(new Response.GetEventByIdResponse(eventDetail));
    }

    public async Task<Result<Response.GetSeatMapResponse>> GetSeatMap(Query.GetSeatMap request, CancellationToken cancellationToken = default)
    {
        var eventExists = await unitOfWork.EventRepository.FindAll(@event => @event.Id == request.EventId)
            .AnyAsync(cancellationToken);
        if (!eventExists)
        {
            throw new TicketingException.EventNotFoundException(request.EventId);
        }

        var tickets = await unitOfWork.TicketRepository.FindAll(ticket => ticket.EventId == request.EventId)
            .OrderBy(ticket => ticket.Seat.Row)
            .ThenBy(ticket => ticket.Seat.Number)
            .Select(ticket => new { ticket.Id, ticket.Seat.Row, ticket.Seat.Number, ticket.Price, ticket.Status })
            .ToListAsync(cancellationToken);

        var availableTicketIds = tickets
            .Where(ticket => ticket.Status == TicketStatus.Available)
            .Select(ticket => ticket.Id)
            .ToList();
        var heldTicketIds = await ticketLockService.GetHeldTicketIdsAsync(availableTicketIds);

        var seats = tickets
            .Select(ticket => new Response.SeatMapSeat(ticket.Id, ticket.Row, ticket.Number, ticket.Price,
                SeatMapStatus.Get(ticket.Status, heldTicketIds.Contains(ticket.Id))))
            .ToList();

        return Result.Success(new Response.GetSeatMapResponse(request.EventId, seats));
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

        // The change is committed after this method returns, so a read in between can cache the old data until it expires.
        await cacheService.RemoveAsync(EventCacheKeys.GetDetailKey(existingEvent.Id), cancellationToken);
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
        await cacheService.RemoveAsync(EventCacheKeys.GetDetailKey(existingEvent.Id), cancellationToken);
        return Result.Success();
    }

    private async Task EnsurePerformerExistsAsync(int performerId, CancellationToken cancellationToken)
    {
        _ = await unitOfWork.PerformerRepository.FindByIdAsync(performerId, cancellationToken)
            ?? throw new TicketingException.PerformerNotFoundException(performerId);
    }
}
