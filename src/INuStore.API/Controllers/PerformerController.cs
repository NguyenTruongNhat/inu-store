using INuStore.API.Filters;
using INuStore.Contract.Service.V1.Performer;
using INuStore.Domain.Enums;
using INuStore.UseCase.Abstractions.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace INuStore.API.Controllers;

[Authorize(Roles = nameof(RoleType.Admin))]
[ApiVersion("1")]
public class PerformerController(IPerformerService performerService) : ApiController
{
    [HttpGet("GetAllPerformers")]
    public async Task<IActionResult> GetAllPerformers(CancellationToken cancellationToken = default)
        => Ok(await performerService.GetAllPerformers(cancellationToken));

    [HttpPost("CreatePerformer")]
    [Validate<Command.CreatePerformer>]
    public async Task<IActionResult> CreatePerformer([FromBody] Command.CreatePerformer request, CancellationToken cancellationToken = default)
        => Ok(await performerService.CreatePerformer(request, cancellationToken));
}
