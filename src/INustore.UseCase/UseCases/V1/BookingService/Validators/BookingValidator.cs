using FluentValidation;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Booking;

namespace INuStore.UseCase.UseCases.V1.BookingService.Validators;

public sealed class GetBookingsValidator : AbstractValidator<Query.GetBookings>
{
    private const int MaxPageSize = PagedResult<Response.BookingResponse>.UpperPageSize;

    public GetBookingsValidator()
    {
        RuleFor(request => request.EventId).GreaterThan(0);
        RuleFor(request => request.Status)
            .Must(status => string.IsNullOrEmpty(status) || BookingDisplayStatus.All.Contains(status, StringComparer.OrdinalIgnoreCase))
            .WithMessage("Status must be Pending, Confirmed, Cancelled or Expired.");
        RuleFor(request => request.PageIndex).InclusiveBetween(1, int.MaxValue / MaxPageSize);
        RuleFor(request => request.PageSize).InclusiveBetween(1, MaxPageSize);
    }
}

public sealed class CancelBookingAsAdminValidator : AbstractValidator<Command.CancelBookingAsAdmin>
{
    public CancelBookingAsAdminValidator()
    {
        RuleFor(request => request.BookingId).NotEmpty();
    }
}
