using INuStore.API.Filters;
using INuStore.Contract.Service.V1.Booking;
using INuStore.Domain.Enums;
using INuStore.UseCase.Abstractions.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace INuStore.API.Controllers;

[Authorize]
[ApiVersion("1")]
public class BookingController(IBookingService bookingService) : ApiController
{
    [Authorize(Roles = nameof(RoleType.Admin))]
    [HttpGet("GetBookings")]
    [Validate<Query.GetBookings>]
    public async Task<IActionResult> GetBookings([FromQuery] Query.GetBookings request, CancellationToken cancellationToken = default)
        => Ok(await bookingService.GetBookings(request, cancellationToken));

    [Authorize(Roles = nameof(RoleType.Admin))]
    [HttpPut("CancelBookingAsAdmin")]
    [Validate<Command.CancelBookingAsAdmin>]
    public async Task<IActionResult> CancelBookingAsAdmin([FromBody] Command.CancelBookingAsAdmin request, CancellationToken cancellationToken = default)
        => Ok(await bookingService.CancelBookingAsAdmin(request, cancellationToken));

    [HttpGet("GetMyBookings")]
    [Validate<Query.GetMyBookings>]
    public async Task<IActionResult> GetMyBookings([FromQuery] Query.GetMyBookings request, CancellationToken cancellationToken = default)
        => Ok(await bookingService.GetMyBookings(request, cancellationToken));

    [HttpPost("ReserveTicket")]
    [Validate<Command.ReserveTicket>]
    public async Task<IActionResult> ReserveTicket([FromBody] Command.ReserveTicket request, CancellationToken cancellationToken = default)
        => Ok(await bookingService.ReserveTicket(request, cancellationToken));

    [HttpPost("CancelBooking")]
    [Validate<Command.CancelBooking>]
    public async Task<IActionResult> CancelBooking([FromBody] Command.CancelBooking request, CancellationToken cancellationToken = default)
        => Ok(await bookingService.CancelBooking(request, cancellationToken));
}
