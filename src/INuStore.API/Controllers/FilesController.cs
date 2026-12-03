using System.Net.Mime;
using INuStore.API.Filters;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.File;
using INuStore.Domain.Enums;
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
    public async Task<IActionResult> Download([FromRoute] DownloadFileRequest request, CancellationToken cancellationToken)
    {
        var (fileName, readResult) = await fileService.DownloadAsync(request.Id, cancellationToken);

        if (readResult.Owner is not null)
        {
            HttpContext.Response.RegisterForDispose(readResult.Owner);
        }

        return File(readResult.Content, MediaTypeNames.Application.Octet, fileName);
    }

    //[Authorize(Roles = nameof(RoleType.Admin))]
    [HttpPost("presigned-upload")]
    [Validate<CreatePresignedUploadRequest>]
    [ProducesResponseType(typeof(Result<Response.PresignedUploadResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> CreatePresignedUpload([FromBody] CreatePresignedUploadRequest request, CancellationToken cancellationToken)
    {
        var result = await fileService.CreatePresignedUploadAsync(request, cancellationToken);
        return Ok(Result.Success(result));
    }

    //[Authorize(Roles = nameof(RoleType.Admin))]
    [HttpPost("{id}/complete-upload")]
    [Validate<DownloadFileRequest>]
    [ProducesResponseType(typeof(Result<Response.FileUploadResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> CompleteUpload([FromRoute] DownloadFileRequest request, CancellationToken cancellationToken)
    {
        var result = await fileService.CompletePresignedUploadAsync(request.Id, cancellationToken);
        return Ok(Result.Success(result));
    }

    //[Authorize(Roles = nameof(RoleType.Admin))]
    [HttpGet("{id}/download")]
    [Validate<DownloadFileRequest>]
    [ProducesResponseType(typeof(Result<Response.PresignedReadResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> DownloadPresigned([FromRoute] DownloadFileRequest request, CancellationToken cancellationToken)
    {
        var result = await fileService.GetPresignedReadAsync(request.Id, inline: false, cancellationToken);
        return Ok(Result.Success(result));
    }

    //[Authorize(Roles = nameof(RoleType.Admin))]
    [HttpGet("{id}/view")]
    [Validate<DownloadFileRequest>]
    [ProducesResponseType(typeof(Result<Response.PresignedReadResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ViewPresigned([FromRoute] DownloadFileRequest request, CancellationToken cancellationToken)
    {
        var result = await fileService.GetPresignedReadAsync(request.Id, inline: true, cancellationToken);
        return Ok(Result.Success(result));
    }

}
