using FluentValidation;
using INuStore.Contract.Service.V1.Performer;

namespace INuStore.UseCase.UseCases.V1.PerformerService.Validators;

public sealed class CreatePerformerValidator : AbstractValidator<Command.CreatePerformer>
{
    public CreatePerformerValidator()
    {
        RuleFor(request => request.Name).NotEmpty().MaximumLength(256);
        RuleFor(request => request.Description).MaximumLength(2000);
    }
}
