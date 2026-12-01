using FluentValidation;
using INuStore.Contract.Service.V1.File;

namespace INuStore.UseCase.UseCases.V1.FileService.Validators;

internal sealed class DownloadFileRequestValidator : AbstractValidator<DownloadFileRequest>
{
    public DownloadFileRequestValidator()
    {
        RuleFor(request => request.Id).NotEmpty();
    }
}
