using FluentValidation;
using INuStore.Contract.Service.V1.Payment;
using INuStore.UseCase.Abstractions.Payments;

namespace INuStore.UseCase.UseCases.V1.PaymentService.Validators;

public sealed class PayBookingValidator : AbstractValidator<Command.PayBooking>
{
    public PayBookingValidator()
    {
        RuleFor(request => request.BookingId).NotEmpty();
        RuleFor(request => request.PaymentToken).NotEmpty().MaximumLength(100);
    }
}

public sealed class PaymentWebhookValidator : AbstractValidator<Command.PaymentWebhook>
{
    public PaymentWebhookValidator()
    {
        RuleFor(request => request.ProviderPaymentId).NotEmpty().MaximumLength(100);
        RuleFor(request => request.Status)
            .Must(status => status is PaymentWebhookFormat.Succeeded or PaymentWebhookFormat.Failed)
            .WithMessage("Status must be succeeded or failed.");
    }
}
