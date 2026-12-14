namespace INuStore.Contract.Service.V1.MediaManagement;

public static class Response
{
    public sealed record PreviewLink(string Url, string ContentType, DateTimeOffset ExpiresAtUtc);

    public sealed record FileListItem(
        Guid Id,
        string OriginalFileName,
        string ContentType,
        long Size,
        string StorageProvider,
        DateTimeOffset CreatedAtUtc);

    public sealed record FileDetail(
        Guid Id,
        string OriginalFileName,
        string ContentType,
        long Size,
        string StorageProvider,
        DateTimeOffset CreatedAtUtc,
        string StorageKey);
}
