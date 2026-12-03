using System.Net.Mime;
using INuStore.Contract.Service.V1.File;
using INuStore.Domain.Entities.Files;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.Storage;
using INuStore.UseCase.Abstractions.UnitOfWork;
using INuStore.UseCase.Exceptions;

namespace INuStore.UseCase.UseCases.V1.FileService;

public sealed class FileService(IEnumerable<IFileStorage> providers, IUnitOfWork unitOfWork, IPresignedFileStorage presignedStorage) : IFileService
{
    private const string PresignedKeyPrefix = "presigned/";

    private static readonly HashSet<string> PreviewContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
        "text/plain"
    };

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
                    ? MediaTypeNames.Application.Octet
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


        // Presigned files are not downloadable via this method, they must be downloaded via a presigned URL.
        if (file.StorageKey.StartsWith(PresignedKeyPrefix, StringComparison.Ordinal))
        {
            throw new StoredFileNotFoundException();
        }

        var storage = providers.SingleOrDefault(provider => provider.Provider == file.StorageProvider) ?? throw new FileStorageProviderConfigurationException();

        var readResult = await storage.OpenReadAsync(file.StorageKey, cancellationToken) ?? throw new StoredFileNotFoundException();

        return (file.OriginalFileName, readResult);
    }

    public async Task<Response.PresignedUploadResponse> CreatePresignedUploadAsync(CreatePresignedUploadRequest request, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();

        var id = Guid.NewGuid();
        var key = $"{PresignedKeyPrefix}{id:N}";
        var expiresAtUtc = DateTimeOffset.UtcNow.AddMinutes(10);
        var signed = await presignedStorage.CreateUploadUrlAsync(key, request.FileName, request.ContentType, expiresAtUtc);

        return new Response.PresignedUploadResponse(id, signed.Url, expiresAtUtc, signed.Headers);
    }

    public async Task<Response.FileUploadResponse> CompletePresignedUploadAsync(Guid id, CancellationToken cancellationToken)
    {
        var key = $"{PresignedKeyPrefix}{id:N}";
        var existing = await unitOfWork.StoredFileRepository.GetByIdAsync(id, cancellationToken);

        if (existing is not null)
        {
            if (existing.StorageProvider != FileStorageProvider.S3 || existing.StorageKey != key)
            {
                throw new StoredFileNotFoundException();
            }

            return ToUploadResponse(existing);
        }

        var metadata = await presignedStorage.GetMetadataAsync(key, cancellationToken);
        var fileName = metadata?.FileName;

        if (metadata is null || string.IsNullOrWhiteSpace(fileName))
        {
            throw new StoredFileNotFoundException();
        }

        var file = new StoredFile
        {
            Id = id,
            OriginalFileName = fileName,
            ContentType = metadata.ContentType,
            Size = metadata.Size,
            StorageProvider = FileStorageProvider.S3,
            StorageKey = key,
            CreatedAtUtc = DateTimeOffset.UtcNow
        };

        unitOfWork.StoredFileRepository.Add(file);
        return ToUploadResponse(file);
    }

    public async Task<Response.PresignedReadResponse> GetPresignedReadAsync(Guid id, bool inline, CancellationToken cancelToken)
    {
        var file = await unitOfWork.StoredFileRepository.GetByIdAsync(id, cancelToken) ?? throw new StoredFileNotFoundException();

        if (file.StorageProvider != FileStorageProvider.S3)
        {
            throw new PresignedFileRequiresS3Exception();
        }

        if (await presignedStorage.GetMetadataAsync(file.StorageKey, cancelToken) is null)
        {
            throw new StoredFileNotFoundException();
        }

        if (inline && !PreviewContentTypes.Contains(file.ContentType))
        {
            throw new FilePreviewNotSupportedException();
        }

        var expiresAtUtc = DateTimeOffset.UtcNow.AddMinutes(5);
        var previewContentType = inline ? file.ContentType : null;
        var url = await presignedStorage.CreateReadUrlAsync(file.StorageKey, file.OriginalFileName, previewContentType, expiresAtUtc);

        return new Response.PresignedReadResponse(url, expiresAtUtc);
    }

    private static Response.FileUploadResponse ToUploadResponse(StoredFile file)
        => new(file.Id, file.OriginalFileName, file.ContentType, file.Size, file.StorageProvider.ToString());

}
