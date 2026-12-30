using INuStore.API.Filters;
using INuStore.Contract.Service.V1.Venue;
using INuStore.Domain.Enums;
using INuStore.UseCase.Abstractions.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace INuStore.API.Controllers;

[Authorize(Roles = nameof(RoleType.Admin))]
[ApiVersion("1")]
public class VenueController(IVenueService venueService) : ApiController
{
    [HttpGet("GetAllVenues")]
    public async Task<IActionResult> GetAllVenues(CancellationToken cancellationToken = default)
        => Ok(await venueService.GetAllVenues(cancellationToken));

    [HttpGet("GetVenueById")]
    [Validate<Query.GetVenueById>]
    public async Task<IActionResult> GetVenueById([FromQuery] Query.GetVenueById request, CancellationToken cancellationToken = default)
        => Ok(await venueService.GetVenueById(request, cancellationToken));

    [HttpPost("CreateVenue")]
    [Validate<Command.CreateVenue>]
    public async Task<IActionResult> CreateVenue([FromBody] Command.CreateVenue request, CancellationToken cancellationToken = default)
        => Ok(await venueService.CreateVenue(request, cancellationToken));

    [HttpPut("UpdateVenue")]
    [Validate<Command.UpdateVenue>]
    public async Task<IActionResult> UpdateVenue([FromBody] Command.UpdateVenue request, CancellationToken cancellationToken = default)
        => Ok(await venueService.UpdateVenue(request, cancellationToken));

    [HttpDelete("DeleteVenue")]
    [Validate<Command.DeleteVenue>]
    public async Task<IActionResult> DeleteVenue([FromBody] Command.DeleteVenue request, CancellationToken cancellationToken = default)
        => Ok(await venueService.DeleteVenue(request, cancellationToken));
}
