using FluentValidation;
using INuStore.Contract.Service.V1.File;

namespace INuStore.UseCase.UseCases.V1.FileService.Validators;

internal sealed class CreatePresignedUploadRequestValidator : AbstractValidator<CreatePresignedUploadRequest>
{
    public CreatePresignedUploadRequestValidator()
    {
        RuleFor(request => request.FileName)
            .NotEmpty()
            .MaximumLength(255)
            .Must(name => name is not null
                && name != "."
                && name != ".."
                && !name.Any(character => char.IsControl(character) || character is '/' or '\\'))
            .WithMessage("Send a file name without directory separators or control characters.");

        RuleFor(request => request.ContentType)
            .NotEmpty()
            .MaximumLength(127)
            .Matches(@"\A[a-zA-Z0-9][a-zA-Z0-9!#$&^_.+-]*/[a-zA-Z0-9][a-zA-Z0-9!#$&^_.+-]*\z");
    }
}
