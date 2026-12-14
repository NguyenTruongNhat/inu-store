using INuStore.Contract.Service.V1.MediaManagement;
using INuStore.UseCase.Abstractions.Storage;

namespace INuStore.UseCase.Abstractions.Services;

public abstract record MediaPreview
{
    public sealed record Content(string ContentType, FileReadResult File) : MediaPreview;
    public sealed record Link(Response.PreviewLink Value) : MediaPreview;
}
