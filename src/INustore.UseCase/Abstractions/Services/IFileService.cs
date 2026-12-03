using INuStore.Contract.Service.V1.File;
using INuStore.UseCase.Abstractions.Storage;

namespace INuStore.UseCase.Abstractions.Services;

public interface IFileService
{
    Task<Response.FileUploadResponse> UploadAsync(Stream content, string originalFileName, string? contentType, CancellationToken token);

    Task<(string FileName, FileReadResult ReadResult)> DownloadAsync(Guid id, CancellationToken token);

    // Presigned upload and read methods are only available for S3 files.
    Task<Response.PresignedUploadResponse> CreatePresignedUploadAsync(CreatePresignedUploadRequest request, CancellationToken token);

    Task<Response.FileUploadResponse> CompletePresignedUploadAsync(Guid id, CancellationToken token);

    Task<Response.PresignedReadResponse> GetPresignedReadAsync(Guid id, bool inline, CancellationToken token);

}
