using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Ticket;
using INuStore.Domain.Enums;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.UnitOfWork;
using Microsoft.EntityFrameworkCore;

namespace INuStore.UseCase.UseCases.V1.TicketService;

public sealed class TicketService(IUnitOfWork unitOfWork) : ITicketService
{
    public async Task<Result<PagedResult<Response.TicketResponse>>> GetTickets(Query.GetTickets request, CancellationToken cancellationToken = default)
    {
        var activeHolds = unitOfWork.BookingRepository.FindActiveHolds(DateTime.UtcNow);
        var tickets = unitOfWork.TicketRepository.FindAll();

        if (request.EventId is int eventId)
        {
            tickets = tickets.Where(ticket => ticket.EventId == eventId);
        }

        if (!string.IsNullOrWhiteSpace(request.Seat))
        {
            var seat = request.Seat.Trim();
            tickets = tickets.Where(ticket => ticket.Seat.Row + ticket.Seat.Number.ToString() == seat);
        }

        if (HasStatus(request, TicketDisplayStatus.Booked))
        {
            tickets = tickets.Where(ticket => ticket.Status == TicketStatus.Booked);
        }
        else if (HasStatus(request, TicketDisplayStatus.Held))
        {
            tickets = tickets.Where(ticket => ticket.Status == TicketStatus.Available
                && activeHolds.Any(booking => booking.TicketId == ticket.Id));
        }
        else if (HasStatus(request, TicketDisplayStatus.Available))
        {
            tickets = tickets.Where(ticket => ticket.Status == TicketStatus.Available
                && !activeHolds.Any(booking => booking.TicketId == ticket.Id));
        }

        var totalCount = await tickets.CountAsync(cancellationToken);
        var rows = await tickets
            .OrderBy(ticket => ticket.EventId)
            .ThenBy(ticket => ticket.Seat.Row)
            .ThenBy(ticket => ticket.Seat.Number)
            .Skip((request.PageIndex - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(ticket => new
            {
                ticket.Id,
                ticket.EventId,
                EventName = ticket.Event.Name,
                ticket.Seat.Row,
                ticket.Seat.Number,
                ticket.Price,
                ticket.Status,
                IsHeld = activeHolds.Any(booking => booking.TicketId == ticket.Id)
            })
            .ToListAsync(cancellationToken);

        var items = rows
            .Select(row => new Response.TicketResponse(row.Id, row.EventId, row.EventName, $"{row.Row}{row.Number}",
                row.Price, TicketDisplayStatus.Get(row.Status, row.IsHeld)))
            .ToList();

        return Result.Success(PagedResult<Response.TicketResponse>.Create(items, request.PageIndex, request.PageSize, totalCount));
    }

    public async Task<Result> UpdateTicketPrice(Command.UpdateTicketPrice request, CancellationToken cancellationToken = default)
    {
        var ticket = await unitOfWork.TicketRepository.FindByIdAsync(request.TicketId, cancellationToken)
            ?? throw new TicketingException.TicketNotFoundException(request.TicketId);

        var isHeld = await unitOfWork.BookingRepository.FindActiveHolds(DateTime.UtcNow)
            .AnyAsync(booking => booking.TicketId == ticket.Id, cancellationToken);
        if (isHeld || ticket.Status == TicketStatus.Booked)
        {
            throw new TicketingException.TicketPriceLockedException();
        }

        ticket.Price = request.Price;
        return Result.Success();
    }

    private static bool HasStatus(Query.GetTickets request, string status)
        => string.Equals(request.Status, status, StringComparison.OrdinalIgnoreCase);
}
