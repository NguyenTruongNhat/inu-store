using FluentValidation;
using INuStore.Contract.Service.V1.Venue;

namespace INuStore.UseCase.UseCases.V1.VenueService.Validators;

public sealed class CreateVenueValidator : AbstractValidator<Command.CreateVenue>
{
    public CreateVenueValidator()
    {
        RuleFor(request => request.Name).NotEmpty().MaximumLength(256);
        RuleFor(request => request.City).NotEmpty().MaximumLength(100);
        RuleFor(request => request.Address).NotEmpty().MaximumLength(500);
        RuleFor(request => request.RowCount).InclusiveBetween(1, 26);
        RuleFor(request => request.SeatsPerRow).InclusiveBetween(1, 50);
    }
}
