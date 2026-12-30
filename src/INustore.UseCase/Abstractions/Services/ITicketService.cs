using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Ticket;

namespace INuStore.UseCase.Abstractions.Services;

public interface ITicketService
{
    Task<Result<PagedResult<Response.TicketResponse>>> GetTickets(Query.GetTickets request, CancellationToken cancellationToken = default);
    Task<Result> UpdateTicketPrice(Command.UpdateTicketPrice request, CancellationToken cancellationToken = default);
}
