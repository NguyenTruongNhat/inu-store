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

    [HttpPost("CreateVenue")]
    [Validate<Command.CreateVenue>]
    public async Task<IActionResult> CreateVenue([FromBody] Command.CreateVenue request, CancellationToken cancellationToken = default)
        => Ok(await venueService.CreateVenue(request, cancellationToken));
}
