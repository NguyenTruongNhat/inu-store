namespace INuStore.UseCase.Abstractions.Storage;

public interface IPresignedFileStorage
{
    Task<PresignedPut> CreateUploadUrlAsync(string key, string fileName, string contentType, DateTimeOffset expiresAtUtc);

    Task<PresignedObject?> GetMetadataAsync(string key, CancellationToken cancellationToken);

    Task<string> CreateReadUrlAsync(string key, string fileName, string? previewContentType, DateTimeOffset expiresAtUtc);
}

public sealed record PresignedPut(string Url, IReadOnlyDictionary<string, string> Headers);

public sealed record PresignedObject(string? FileName, string ContentType, long Size);
