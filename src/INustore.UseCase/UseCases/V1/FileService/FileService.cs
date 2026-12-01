using INuStore.Contract.Service.V1.File;
using INuStore.Domain.Entities.Files;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.Storage;
using INuStore.UseCase.Abstractions.UnitOfWork;
using INuStore.UseCase.Exceptions;

namespace INuStore.UseCase.UseCases.V1.FileService;

public sealed class FileService(IEnumerable<IFileStorage> providers, IUnitOfWork unitOfWork): IFileService
{
    public async Task<Response.FileUploadResponse> UploadAsync(Stream content, string originalFileName, string? contentType,
                                                                CancellationToken cancellationToken)
    {
        var parameter = await unitOfWork.ApplicationParameterRepository.GetByKeyAsync("FileStorageProvider", cancellationToken);

        var storage = providers.SingleOrDefault(provider =>
            string.Equals(provider.Provider.ToString(), parameter?.Value, StringComparison.OrdinalIgnoreCase))
            ?? throw new FileStorageProviderConfigurationException();

        var id = Guid.NewGuid();
        var key = id.ToString("N");

        var size = await storage.SaveAsync(key, content, cancellationToken);

        try
        {
            var file = new StoredFile
            {
                Id = id,
                OriginalFileName = originalFileName,
                ContentType = string.IsNullOrWhiteSpace(contentType)
                    ? "application/octet-stream"
                    : contentType,
                Size = size,
                StorageProvider = storage.Provider,
                StorageKey = key,
                CreatedAtUtc = DateTimeOffset.UtcNow
            };

            unitOfWork.StoredFileRepository.Add(file);
            await unitOfWork.SaveChangesAsync(cancellationToken);

            return new Response.FileUploadResponse(
                file.Id,
                file.OriginalFileName,
                file.ContentType,
                file.Size,
                file.StorageProvider.ToString());
        }
        catch
        {
            await storage.DeleteAsync(key, CancellationToken.None);
            throw;
        }
    }

    public async Task<(string FileName, FileReadResult ReadResult)> DownloadAsync(Guid id, CancellationToken cancellationToken)
    {
        var file = await unitOfWork.StoredFileRepository.GetByIdAsync(id, cancellationToken) ?? throw new StoredFileNotFoundException();

        var storage = providers.SingleOrDefault(provider => provider.Provider == file.StorageProvider) ?? throw new FileStorageProviderConfigurationException();

        var readResult = await storage.OpenReadAsync(file.StorageKey, cancellationToken) ?? throw new StoredFileNotFoundException();

        return (file.OriginalFileName, readResult);
    }
}
