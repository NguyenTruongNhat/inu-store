using INuStore.API.Filters;
using INuStore.Contract.Service.V1.Notification;
using INuStore.Domain.Enums;
using INuStore.UseCase.Abstractions.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace INuStore.API.Controllers;

[Authorize(Roles = nameof(RoleType.Admin))]
[ApiVersion("1")]
public class NotificationController(INotificationService notificationService) : ApiController
{
    [HttpGet("GetNotifications")]
    [Validate<Query.GetNotifications>]
    public async Task<IActionResult> GetNotifications(
        [FromQuery] Query.GetNotifications request, CancellationToken cancellationToken = default)
        => Ok(await notificationService.GetNotifications(request, cancellationToken));

    [HttpGet("GetNotificationById")]
    [Validate<Query.GetNotificationById>]
    public async Task<IActionResult> GetNotificationById(
        [FromQuery] Query.GetNotificationById request, CancellationToken cancellationToken = default)
        => Ok(await notificationService.GetNotificationById(request, cancellationToken));

    [HttpPut("UpdateNotificationBody")]
    [Validate<Command.UpdateNotificationBody>]
    public async Task<IActionResult> UpdateNotificationBody(
        [FromBody] Command.UpdateNotificationBody request, CancellationToken cancellationToken = default)
        => Ok(await notificationService.UpdateNotificationBody(request, cancellationToken));
}
