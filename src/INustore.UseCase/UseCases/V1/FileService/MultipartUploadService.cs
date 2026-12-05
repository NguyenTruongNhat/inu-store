using INuStore.Contract.Service.V1.File;
using INuStore.Domain.Entities.Files;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Abstractions.Caching;
using INuStore.UseCase.Abstractions.Security;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.Storage;
using INuStore.UseCase.Abstractions.UnitOfWork;

namespace INuStore.UseCase.UseCases.V1.FileService;

public sealed class MultipartUploadService(IMultipartFileStorage multipartStorage, IPresignedFileStorage presignedStorage,
                                           ICacheService cache, ICurrentUser currentUser, IUnitOfWork unitOfWork) : IMultipartUploadService
{
    private const int PartSize = 5 * 1024 * 1024; // 5 MB
    internal const int MaxPartCount = 128; // 128 parts
    internal const long MaxFileSize = (long)PartSize * MaxPartCount; // 640 MB

    public async Task<StartMultipartUploadResponse> StartAsync(StartMultipartUploadRequest request, CancellationToken token)
    {
        var userId = GetUserId();
        var id = Guid.NewGuid();
        var key = GetStorageKey(id);
        var partCount = (int)((request.Size + PartSize - 1) / PartSize); // example: (10 + 5 - 1) / 5 = 2 parts 
        var expiresAtUtc = DateTimeOffset.UtcNow.AddHours(1);

        var uploadId = await multipartStorage.StartAsync(key, request.File.ContentType, token);
        var session = new UploadSession(userId, uploadId, request.File.FileName, request.File.ContentType, request.Size, partCount, expiresAtUtc);

        await cache.SetAsync(GetCacheKey(id), session, expiresAtUtc, token);

        return new StartMultipartUploadResponse(id, PartSize, partCount, expiresAtUtc);
    }


    public async Task<SignMultipartPartResponse> SignPartAsync(Guid id, int partNumber, CancellationToken token)
    {
        var session = await GetSessionAsync(id, token);

        if (partNumber < 1 || partNumber > session.PartCount)
        {
            throw new MultipartUploadException("The part number is outside the upload session.");
        }

        var expiresAtUtc = DateTimeOffset.UtcNow.AddMinutes(10);

        if (expiresAtUtc > session.ExpiresAtUtc)
        {
            expiresAtUtc = session.ExpiresAtUtc;
        }

        var url = await multipartStorage.SignPartAsync(GetStorageKey(id), session.UploadId, partNumber, expiresAtUtc);

        return new SignMultipartPartResponse(url, expiresAtUtc);
    }

    public async Task<Response.FileUploadResponse> CompleteAsync(Guid id, CompleteMultipartUploadRequest request, CancellationToken token)
    {
        var session = await GetSessionAsync(id, token);
        var key = GetStorageKey(id);
        var existing = await unitOfWork.StoredFileRepository.GetByIdAsync(id, token);

        if (existing is not null)
        {
            return ToResponse(existing);
        }

        var parts = request.Parts.OrderBy(part => part.PartNumber).ToArray();
        var expectedNumbers = Enumerable.Range(1, session.PartCount);

        if (!parts.Select(part => part.PartNumber).SequenceEqual(expectedNumbers))
        {
            throw new MultipartUploadException("Send one ETag for every part in the upload session.");
        }

        // A previous request may have completed S3 before its SQL transaction failed.
        var metadata = await presignedStorage.GetMetadataAsync(key, token);

        if (metadata is null)
        {
            await multipartStorage.CompleteAsync(key, session.UploadId, session.Size, parts, token);
            metadata = await presignedStorage.GetMetadataAsync(key, token);
        }

        if (metadata is null || metadata.Size != session.Size)
        {
            throw new MultipartUploadException("The uploaded object does not match the expected file size.");
        }

        var file = new StoredFile
        {
            Id = id,
            OriginalFileName = session.FileName,
            ContentType = session.ContentType,
            Size = metadata.Size,
            StorageProvider = FileStorageProvider.S3,
            StorageKey = key,
            CreatedAtUtc = DateTimeOffset.UtcNow
        };

        unitOfWork.StoredFileRepository.Add(file);

        return ToResponse(file);
    }

    public async Task AbortAsync(Guid id, CancellationToken token)
    {
        var session = await GetSessionAsync(id, token);
        var key = GetStorageKey(id);

        if (await presignedStorage.GetMetadataAsync(key, token) is not null)
        {
            throw new MultipartUploadException("The object has already been assembled.");
        }

        await multipartStorage.AbortAsync(key, session.UploadId, token);
        await cache.RemoveAsync(GetCacheKey(id), token);
    }

    private async Task<UploadSession> GetSessionAsync(Guid id, CancellationToken token)
    {
        var userId = GetUserId();
        var session = await cache.GetAsync<UploadSession>(GetCacheKey(id), token);

        if (session is null || session.UserId != userId || session.ExpiresAtUtc <= DateTimeOffset.UtcNow)
        {
            throw new StoredFileNotFoundException();
        }

        return session;
    }

    private int GetUserId() => currentUser.UserId ?? throw new StoredFileNotFoundException();

    private static string GetCacheKey(Guid id) => $"multipart-upload:{id:N}";

    private static string GetStorageKey(Guid id) => $"presigned/multipart/{id:N}";

    private static Response.FileUploadResponse ToResponse(StoredFile file)
        => new(file.Id, file.OriginalFileName, file.ContentType, file.Size, file.StorageProvider.ToString());

    private sealed record UploadSession(int UserId, string UploadId, string FileName, string ContentType,
        long Size, int PartCount, DateTimeOffset ExpiresAtUtc);
}
