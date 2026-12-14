using INuStore.Contract.Abstractions.Share;

namespace INuStore.Contract.Service.V1.MediaManagement;

public static class Query
{
    public sealed record GetFiles(
        int PageIndex = PagedResult<Response.FileListItem>.DefaultPageIndex,
        int PageSize = PagedResult<Response.FileListItem>.DefaultPageSize);

    public sealed record GetFileDetail(Guid Id);
}
