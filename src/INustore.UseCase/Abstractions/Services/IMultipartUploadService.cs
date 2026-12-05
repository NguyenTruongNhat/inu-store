using INuStore.Contract.Service.V1.File;

namespace INuStore.UseCase.Abstractions.Services;

public interface IMultipartUploadService
{
    Task<StartMultipartUploadResponse> StartAsync(StartMultipartUploadRequest request, CancellationToken token);

    Task<SignMultipartPartResponse> SignPartAsync(Guid id, int partNumber, CancellationToken token);

    Task<Response.FileUploadResponse> CompleteAsync(Guid id, CompleteMultipartUploadRequest request,
        CancellationToken token);

    Task AbortAsync(Guid id, CancellationToken token);
}
