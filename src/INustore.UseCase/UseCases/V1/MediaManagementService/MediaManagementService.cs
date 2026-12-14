using AutoMapper;
using AutoMapper.QueryableExtensions;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.MediaManagement;
using INuStore.Domain.Entities.Files;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.Storage;
using INuStore.UseCase.Abstractions.UnitOfWork;
using INuStore.UseCase.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace INuStore.UseCase.UseCases.V1.MediaManagementService;

public sealed class MediaManagementService(
    IUnitOfWork unitOfWork,
    IMapper mapper,
    Func<FileStorageProvider, IFileStorage?> getStorage,
    Func<IPresignedFileStorage> getPresignedStorage) : IMediaManagementService
{
    private const string CsvContentType = "text/csv";
    private const long MaxCsvPreviewSize = 5L * 1024 * 1024;
    private const long MaxStreamPreviewSize = 64L * 1024 * 1024;

    private static readonly HashSet<string> PreviewContentTypes =
    [
        "image/jpeg", "image/png", "image/gif", "image/webp",
        "video/mp4", "video/webm", "application/pdf", CsvContentType
    ];

    public async Task<Result<PagedResult<Response.FileListItem>>> GetFilesAsync(
        Query.GetFiles request, CancellationToken cancellationToken)
    {
        var query = unitOfWork.StoredFileRepository.FindAll();
        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(file => file.CreatedAtUtc)
            .ThenByDescending(file => file.Id)
            .Skip((request.PageIndex - 1) * request.PageSize)
            .Take(request.PageSize)
            .ProjectTo<Response.FileListItem>(mapper.ConfigurationProvider)
            .ToListAsync(cancellationToken);

        var page = PagedResult<Response.FileListItem>.Create(items, request.PageIndex, request.PageSize, totalCount);
        return Result.Success(page);
    }

    public async Task<Result<Response.FileDetail>> GetFileDetailAsync(
        Query.GetFileDetail request, CancellationToken cancellationToken)
    {
        var file = await unitOfWork.StoredFileRepository.GetByIdAsync(request.Id, cancellationToken)
            ?? throw new StoredFileNotFoundException();

        return Result.Success(mapper.Map<Response.FileDetail>(file));
    }

    public async Task<MediaPreview> GetPreviewAsync(Guid id, CancellationToken cancellationToken)
    {
        var file = await unitOfWork.StoredFileRepository.GetByIdAsync(id, cancellationToken)
            ?? throw new StoredFileNotFoundException();
        var contentType = GetPreviewContentType(file);
        var isS3 = file.StorageProvider == FileStorageProvider.S3;

        if (isS3 && contentType != CsvContentType)
        {
            var presignedStorage = getPresignedStorage();
            _ = await presignedStorage.GetMetadataAsync(file.StorageKey, cancellationToken)
                ?? throw new StoredFileNotFoundException();
            var expiresAtUtc = DateTimeOffset.UtcNow.AddMinutes(5);
            var url = await presignedStorage.CreateReadUrlAsync(
                file.StorageKey, file.OriginalFileName, contentType, expiresAtUtc);

            return new MediaPreview.Link(new Response.PreviewLink(url, contentType, expiresAtUtc));
        }

        var maxSize = contentType == CsvContentType ? MaxCsvPreviewSize : MaxStreamPreviewSize;
        if (file.Size > maxSize)
        {
            throw new FilePreviewTooLargeException();
        }

        if (isS3)
        {
            var metadata = await getPresignedStorage().GetMetadataAsync(file.StorageKey, cancellationToken)
                ?? throw new StoredFileNotFoundException();
            if (metadata.Size > maxSize)
            {
                throw new FilePreviewTooLargeException();
            }
        }

        var storage = getStorage(file.StorageProvider)
            ?? throw new FileStorageProviderConfigurationException();
        var result = await storage.OpenReadAsync(file.StorageKey, cancellationToken)
            ?? throw new StoredFileNotFoundException();

        if (result.Content.CanSeek && result.Content.Length > maxSize)
        {
            await result.Content.DisposeAsync();
            result.Owner?.Dispose();
            throw new FilePreviewTooLargeException();
        }

        return new MediaPreview.Content(contentType, result);
    }

    private static string GetPreviewContentType(StoredFile file)
    {
        var contentType = file.ContentType.Split(';', 2)[0].Trim().ToLowerInvariant();
        if (contentType is "application/octet-stream" or "text/plain" or "application/vnd.ms-excel" &&
            file.OriginalFileName.EndsWith(".csv", StringComparison.OrdinalIgnoreCase))
        {
            return CsvContentType;
        }

        return PreviewContentTypes.Contains(contentType) ? contentType : throw new FilePreviewNotSupportedException();
    }
}
