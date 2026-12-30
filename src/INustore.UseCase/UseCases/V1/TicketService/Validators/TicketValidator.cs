using FluentValidation;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Ticket;

namespace INuStore.UseCase.UseCases.V1.TicketService.Validators;

public sealed class GetTicketsValidator : AbstractValidator<Query.GetTickets>
{
    private const int MaxPageSize = PagedResult<Response.TicketResponse>.UpperPageSize;

    public GetTicketsValidator()
    {
        RuleFor(request => request.EventId).GreaterThan(0);
        RuleFor(request => request.Status)
            .Must(status => string.IsNullOrEmpty(status) || TicketDisplayStatus.All.Contains(status, StringComparer.OrdinalIgnoreCase))
            .WithMessage("Status must be Available, Held or Booked.");
        RuleFor(request => request.PageIndex).InclusiveBetween(1, int.MaxValue / MaxPageSize);
        RuleFor(request => request.PageSize).InclusiveBetween(1, MaxPageSize);
    }
}

public sealed class UpdateTicketPriceValidator : AbstractValidator<Command.UpdateTicketPrice>
{
    public UpdateTicketPriceValidator()
    {
        RuleFor(request => request.TicketId).GreaterThan(0);
        RuleFor(request => request.Price).GreaterThan(0).PrecisionScale(18, 2, ignoreTrailingZeros: true);
    }
}
