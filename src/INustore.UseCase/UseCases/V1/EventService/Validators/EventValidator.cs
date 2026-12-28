using FluentValidation;
using INuStore.Contract.Service.V1.Event;
using INuStore.Domain.Enums;

namespace INuStore.UseCase.UseCases.V1.EventService.Validators;

public sealed class CreateEventValidator : AbstractValidator<Command.CreateEvent>
{
    public CreateEventValidator()
    {
        RuleFor(request => request.VenueId).GreaterThan(0);
        RuleFor(request => request.PerformerId).GreaterThan(0);
        RuleFor(request => request.Name).NotEmpty().MaximumLength(256);
        RuleFor(request => request.Description).MaximumLength(2000);
        RuleFor(request => request.Price).GreaterThan(0).PrecisionScale(18, 2, ignoreTrailingZeros: true);

        RuleFor(request => request.Category)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .Must(IsKnownCategory)
            .WithMessage("Category must be Music, Theatre, Sports, Comedy or Other.");

        RuleFor(request => request.StartsAtUtc)
            .Must(startsAt => startsAt.Kind == DateTimeKind.Utc)
            .WithMessage("StartsAtUtc must be a UTC time ending with Z.")
            .GreaterThan(_ => DateTime.UtcNow)
            .WithMessage("StartsAtUtc must be in the future.");
    }

    private static bool IsKnownCategory(string category)
    {
        return EventCategory.TryFromName(category, ignoreCase: true, out _);
    }
}
