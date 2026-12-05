using INuStore.Contract.Service.V1.File;

namespace INuStore.UseCase.Abstractions.Storage;

public interface IMultipartFileStorage
{
    Task<string> StartAsync(string key, string contentType, CancellationToken cancellationToken);

    Task<string> SignPartAsync(string key, string uploadId, int partNumber, DateTimeOffset expiresAtUtc);

    Task CompleteAsync(string key, string uploadId, long size, IReadOnlyList<UploadedPart> parts,
        CancellationToken cancellationToken);

    Task AbortAsync(string key, string uploadId, CancellationToken cancellationToken);
}
