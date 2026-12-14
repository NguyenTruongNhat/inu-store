using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.MediaManagement;

namespace INuStore.UseCase.Abstractions.Services;

public interface IMediaManagementService
{
    Task<Result<PagedResult<Response.FileListItem>>> GetFilesAsync(
        Query.GetFiles request, CancellationToken cancellationToken);

    Task<Result<Response.FileDetail>> GetFileDetailAsync(
        Query.GetFileDetail request, CancellationToken cancellationToken);

    Task<MediaPreview> GetPreviewAsync(Guid id, CancellationToken cancellationToken);
}
