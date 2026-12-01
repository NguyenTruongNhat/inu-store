using INuStore.API.Filters;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.File;
using INuStore.UseCase.Abstractions.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace INuStore.API.Controllers;

[ApiVersion("1")]
public sealed class FilesController(IFileService fileService) : ApiController
{
    [HttpPost("buffered")]
    [Consumes("multipart/form-data")] // this request only allows content-type multipart/form-data
    public async Task<IActionResult> UploadBuffered(IFormFile? file, CancellationToken cancellationToken)
    {
        var form = await Request.ReadFormAsync(cancellationToken);

        if (file is null || form.Files.Count != 1 || form.Count != 0)
        {
            return BadRequest("Send exactly one file in the 'file' field.");
        }

        await using var content = file.OpenReadStream();

        var result = await fileService.UploadAsync(content, file.FileName, file.ContentType, cancellationToken);

        return Ok(Result.Success(result));
    }


    [AllowAnonymous]
    [HttpGet("{id}")]
    [Validate<DownloadFileRequest>]
    [ProducesResponseType(typeof(FileStreamResult), StatusCodes.Status200OK)]
    public async Task<IActionResult> Download(
    [FromRoute] DownloadFileRequest request,
    CancellationToken cancellationToken)
    {
        var (fileName, readResult) = await fileService.DownloadAsync(request.Id, cancellationToken);

        if (readResult.Owner is not null)
        {
            HttpContext.Response.RegisterForDispose(readResult.Owner);
        }

        return File(readResult.Content, "application/octet-stream", fileName);
    }
}
