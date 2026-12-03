namespace INuStore.Contract.Service.V1.File;

public static class Response
{
    public sealed record FileUploadResponse(Guid Id, string OriginalFileName, string ContentType, long Size, string StorageProvider);

    public sealed record PresignedUploadResponse(Guid FileId, string Url, DateTimeOffset ExpiresAtUtc, IReadOnlyDictionary<string, string> Headers);

    public sealed record PresignedReadResponse(string Url, DateTimeOffset ExpiresAtUtc);
}
