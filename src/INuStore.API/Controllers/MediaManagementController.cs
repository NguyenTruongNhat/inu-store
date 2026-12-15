using INuStore.API.Filters;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.MediaManagement;
using INuStore.Domain.Enums;
using INuStore.UseCase.Abstractions.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace INuStore.API.Controllers;

[ApiVersion("1")]
[Authorize(Roles = nameof(RoleType.Admin))]
public sealed class MediaManagementController(IMediaManagementService service) : ApiController
{
    [HttpGet]
    [Validate<Query.GetFiles>]
    [ProducesResponseType(typeof(Result<PagedResult<Response.FileListItem>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFiles([FromQuery] Query.GetFiles request, CancellationToken cancellationToken)
        => Ok(await service.GetFilesAsync(request, cancellationToken));

    [HttpGet("{id}")]
    [Validate<Query.GetFileDetail>]
    [ProducesResponseType(typeof(Result<Response.FileDetail>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFileDetail(
        [FromRoute] Query.GetFileDetail request, CancellationToken cancellationToken)
        => Ok(await service.GetFileDetailAsync(request, cancellationToken));

    [HttpGet("{id}/preview")]
    [Validate<Query.GetFileDetail>]
    [ProducesResponseType(typeof(Result<Response.PreviewLink>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPreview(
        [FromRoute] Query.GetFileDetail request, CancellationToken cancellationToken)
    {
        var preview = await service.GetPreviewAsync(request.Id, cancellationToken);
        Response.Headers.CacheControl = "no-store"; // Prevent caching of the response
        Response.Headers.XContentTypeOptions = "nosniff"; // Prevent MIME type sniffing

        if (preview is MediaPreview.Content content)
        {
            if (content.File.Owner is not null)
            {
                HttpContext.Response.RegisterForDispose(content.File.Owner);
            }

            return File(content.File.Content, content.ContentType);
        }

        return Ok(Result.Success(((MediaPreview.Link)preview).Value));
    }
}
