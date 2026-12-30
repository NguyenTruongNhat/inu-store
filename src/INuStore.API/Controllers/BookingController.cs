using INuStore.API.Filters;
using INuStore.Contract.Service.V1.Booking;
using INuStore.Domain.Enums;
using INuStore.UseCase.Abstractions.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace INuStore.API.Controllers;

[Authorize(Roles = nameof(RoleType.Admin))]
[ApiVersion("1")]
public class BookingController(IBookingService bookingService) : ApiController
{
    [HttpGet("GetBookings")]
    [Validate<Query.GetBookings>]
    public async Task<IActionResult> GetBookings([FromQuery] Query.GetBookings request, CancellationToken cancellationToken = default)
        => Ok(await bookingService.GetBookings(request, cancellationToken));

    [HttpPut("CancelBookingAsAdmin")]
    [Validate<Command.CancelBookingAsAdmin>]
    public async Task<IActionResult> CancelBookingAsAdmin([FromBody] Command.CancelBookingAsAdmin request, CancellationToken cancellationToken = default)
        => Ok(await bookingService.CancelBookingAsAdmin(request, cancellationToken));
}
