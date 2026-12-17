using FluentValidation;

namespace INuStore.API.Models;

public sealed class UserImportForm
{
    public const int MaxFileSize = 2 * 1024 * 1024;
    public IFormFile? File { get; init; }
}

internal sealed class UserImportFormValidator : AbstractValidator<UserImportForm>
{
    public UserImportFormValidator()
    {
        RuleFor(request => request.File)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage("Choose an Excel workbook.")
            .Must(file => file!.Length is > 0 and <= UserImportForm.MaxFileSize)
            .WithMessage("The workbook must be non-empty and no larger than 2 MiB.")
            .Must(file => string.Equals(Path.GetExtension(file!.FileName), ".xlsx", StringComparison.OrdinalIgnoreCase))
            .WithMessage("Choose an .xlsx workbook.");
    }
}
