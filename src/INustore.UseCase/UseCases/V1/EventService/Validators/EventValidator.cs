using FluentValidation;
using INuStore.Contract.Abstractions.Share;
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
        RuleFor(request => request.Category).MustBeKnownCategory();
        RuleFor(request => request.StartsAtUtc)
            .MustBeUtcStartTime()
            .GreaterThan(_ => DateTime.UtcNow)
            .WithMessage("StartsAtUtc must be in the future.");
    }
}

public sealed class UpdateEventValidator : AbstractValidator<Command.UpdateEvent>
{
    public UpdateEventValidator()
    {
        RuleFor(request => request.EventId).GreaterThan(0);
        RuleFor(request => request.PerformerId).GreaterThan(0);
        RuleFor(request => request.Name).NotEmpty().MaximumLength(256);
        RuleFor(request => request.Description).MaximumLength(2000);
        RuleFor(request => request.Category).MustBeKnownCategory();

        // EventService checks that a changed start time is in the future.
        RuleFor(request => request.StartsAtUtc).MustBeUtcStartTime();
    }
}

public sealed class DeleteEventValidator : AbstractValidator<Command.DeleteEvent>
{
    public DeleteEventValidator()
    {
        RuleFor(request => request.EventId).GreaterThan(0);
    }
}

public sealed class SearchEventsValidator : AbstractValidator<Query.SearchEvents>
{
    private const int MaxPageSize = PagedResult<Response.EventSummary>.UpperPageSize;

    public SearchEventsValidator()
    {
        RuleFor(request => request.Term).MaximumLength(256);
        RuleFor(request => request.City).MaximumLength(256);
        RuleFor(request => request.Category)
            .Must(category => string.IsNullOrEmpty(category) || EventCategory.TryFromName(category, ignoreCase: true, out _))
            .WithMessage(EventRules.UnknownCategoryMessage);
        RuleFor(request => request.From).Must(BeUtcWhenProvided).WithMessage("From must be a UTC time ending with Z.");
        RuleFor(request => request.To).Must(BeUtcWhenProvided).WithMessage("To must be a UTC time ending with Z.");
        RuleFor(request => request.To)
            .GreaterThan(request => request.From)
            .When(request => request.From.HasValue && request.To.HasValue)
            .WithMessage("To must be later than From.");
        RuleFor(request => request.PageIndex).InclusiveBetween(1, int.MaxValue / MaxPageSize);
        RuleFor(request => request.PageSize).InclusiveBetween(1, MaxPageSize);
    }

    private static bool BeUtcWhenProvided(DateTime? value) => value is null || value.Value.Kind == DateTimeKind.Utc;
}

public sealed class GetEventByIdValidator : AbstractValidator<Query.GetEventById>
{
    public GetEventByIdValidator()
    {
        RuleFor(request => request.EventId).GreaterThan(0);
    }
}

public sealed class GetSeatMapValidator : AbstractValidator<Query.GetSeatMap>
{
    public GetSeatMapValidator()
    {
        RuleFor(request => request.EventId).GreaterThan(0);
    }
}

internal static class EventRules
{
    public const string UnknownCategoryMessage = "Category must be Music, Theatre, Sports, Comedy or Other.";

    public static IRuleBuilderOptions<T, string> MustBeKnownCategory<T>(this IRuleBuilderInitial<T, string> rule)
        => rule
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .Must(category => EventCategory.TryFromName(category, ignoreCase: true, out _))
            .WithMessage(UnknownCategoryMessage);

    public static IRuleBuilderOptions<T, DateTime> MustBeUtcStartTime<T>(this IRuleBuilderInitial<T, DateTime> rule)
        => rule
            .Must(value => value.Kind == DateTimeKind.Utc)
            .WithMessage("StartsAtUtc must be a UTC time ending with Z.");
}
