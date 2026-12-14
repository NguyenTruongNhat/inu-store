using FluentValidation;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.MediaManagement;

namespace INuStore.UseCase.UseCases.V1.MediaManagementService.Validators;

internal sealed class GetFilesValidator : AbstractValidator<Query.GetFiles>
{
    private const int MaxPageSize = PagedResult<Response.FileListItem>.UpperPageSize;

    public GetFilesValidator()
    {
        RuleFor(request => request.PageIndex).InclusiveBetween(1, int.MaxValue / MaxPageSize);
        RuleFor(request => request.PageSize).InclusiveBetween(1, MaxPageSize);
    }
}

internal sealed class GetFileDetailValidator : AbstractValidator<Query.GetFileDetail>
{
    public GetFileDetailValidator()
    {
        RuleFor(request => request.Id).NotEmpty();
    }
}
