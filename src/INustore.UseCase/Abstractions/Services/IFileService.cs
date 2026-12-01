using INuStore.UseCase.Abstractions.Storage;
using INuStore.Contract.Service.V1.File;

namespace INuStore.UseCase.Abstractions.Services;

public interface IFileService
{
    Task<Response.FileUploadResponse> UploadAsync(
        Stream content, string originalFileName, string? contentType, CancellationToken cancellationToken);

    Task<(string FileName, FileReadResult ReadResult)> DownloadAsync(Guid id, CancellationToken cancellationToken);
}
