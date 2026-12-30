using INuStore.API.Filters;
using INuStore.Contract.Service.V1.Event;
using INuStore.Domain.Enums;
using INuStore.UseCase.Abstractions.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace INuStore.API.Controllers;

[Authorize(Roles = nameof(RoleType.Admin))]
[ApiVersion("1")]
public class EventController(IEventService eventService) : ApiController
{
    [HttpGet("GetAllEvents")]
    public async Task<IActionResult> GetAllEvents(CancellationToken cancellationToken = default)
        => Ok(await eventService.GetAllEvents(cancellationToken));

    [AllowAnonymous]
    [HttpGet("SearchEvents")]
    [Validate<Query.SearchEvents>]
    public async Task<IActionResult> SearchEvents([FromQuery] Query.SearchEvents request, CancellationToken cancellationToken = default)
        => Ok(await eventService.SearchEvents(request, cancellationToken));

    [AllowAnonymous]
    [HttpGet("GetEventById")]
    [Validate<Query.GetEventById>]
    public async Task<IActionResult> GetEventById([FromQuery] Query.GetEventById request, CancellationToken cancellationToken = default)
        => Ok(await eventService.GetEventById(request, cancellationToken));

    [AllowAnonymous]
    [HttpGet("GetSeatMap")]
    [Validate<Query.GetSeatMap>]
    public async Task<IActionResult> GetSeatMap([FromQuery] Query.GetSeatMap request, CancellationToken cancellationToken = default)
        => Ok(await eventService.GetSeatMap(request, cancellationToken));

    [HttpPost("CreateEvent")]
    [Validate<Command.CreateEvent>]
    public async Task<IActionResult> CreateEvent([FromBody] Command.CreateEvent request, CancellationToken cancellationToken = default)
        => Ok(await eventService.CreateEvent(request, cancellationToken));

    [HttpPut("UpdateEvent")]
    [Validate<Command.UpdateEvent>]
    public async Task<IActionResult> UpdateEvent([FromBody] Command.UpdateEvent request, CancellationToken cancellationToken = default)
        => Ok(await eventService.UpdateEvent(request, cancellationToken));

    [HttpDelete("DeleteEvent")]
    [Validate<Command.DeleteEvent>]
    public async Task<IActionResult> DeleteEvent([FromBody] Command.DeleteEvent request, CancellationToken cancellationToken = default)
        => Ok(await eventService.DeleteEvent(request, cancellationToken));
}
