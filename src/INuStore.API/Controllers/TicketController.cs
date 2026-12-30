using INuStore.API.Filters;
using INuStore.Contract.Service.V1.Ticket;
using INuStore.Domain.Enums;
using INuStore.UseCase.Abstractions.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace INuStore.API.Controllers;

[Authorize(Roles = nameof(RoleType.Admin))]
[ApiVersion("1")]
public class TicketController(ITicketService ticketService) : ApiController
{
    [HttpGet("GetTickets")]
    [Validate<Query.GetTickets>]
    public async Task<IActionResult> GetTickets([FromQuery] Query.GetTickets request, CancellationToken cancellationToken = default)
        => Ok(await ticketService.GetTickets(request, cancellationToken));

    [HttpPut("UpdateTicketPrice")]
    [Validate<Command.UpdateTicketPrice>]
    public async Task<IActionResult> UpdateTicketPrice([FromBody] Command.UpdateTicketPrice request, CancellationToken cancellationToken = default)
        => Ok(await ticketService.UpdateTicketPrice(request, cancellationToken));
}
