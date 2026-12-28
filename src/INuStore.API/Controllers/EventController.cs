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
    [HttpPost("CreateEvent")]
    [Validate<Command.CreateEvent>]
    public async Task<IActionResult> CreateEvent([FromBody] Command.CreateEvent request, CancellationToken cancellationToken = default)
        => Ok(await eventService.CreateEvent(request, cancellationToken));
}
