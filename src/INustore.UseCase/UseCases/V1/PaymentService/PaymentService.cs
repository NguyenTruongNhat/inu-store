using System.Text.Json;
using FluentValidation;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Payment;
using INuStore.Domain.Entities.Ticketing;
using INuStore.Domain.Enums;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Abstractions.Caching;
using INuStore.UseCase.Abstractions.Payments;
using INuStore.UseCase.Abstractions.Security;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.UnitOfWork;
using INuStore.UseCase.Exceptions;
using INuStore.UseCase.UseCases.V1.BookingService;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace INuStore.UseCase.UseCases.V1.PaymentService;

public sealed class PaymentService(IUnitOfWork unitOfWork, ICurrentUser currentUser, ITicketLockService ticketLockService,
    IPaymentGateway paymentGateway, IPaymentWebhookSigner webhookSigner, IValidator<Command.PaymentWebhook> webhookValidator,
    IOptions<TicketingOptions> ticketingOptions) : IPaymentService
{
    private const int MaxPaymentAttempts = 3;

    public async Task<Result<Response.PayBookingResponse>> PayBooking(Command.PayBooking request, CancellationToken cancellationToken = default)
    {
        var userId = currentUser.UserId ?? throw new InvalidTokenException();
        var booking = await unitOfWork.BookingRepository
            .FindByIdAsync(request.BookingId, cancellationToken, booking => booking.Ticket);

        // Return 404 for another user's booking, so its existence is not revealed.
        if (booking is null || booking.UserId != userId)
        {
            throw new TicketingException.BookingNotFoundException(request.BookingId);
        }

        EnsureBookingCanBePaid(booking);
        var previousAttempts = await CountPreviousAttemptsAsync(booking.Id, cancellationToken);

        var payment = new Payment { Id = Guid.CreateVersion7(), BookingId = booking.Id, Amount = booking.Amount };
        unitOfWork.PaymentRepository.Add(payment);

        // Changing the booking also changes its RowVersion, so a parallel pay or cancel request fails with a conflict.
        var holdDuration = TimeSpan.FromMinutes(ticketingOptions.Value.HoldMinutes);
        booking.ExpiresAtUtc = DateTime.UtcNow.Add(holdDuration);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        // Throwing here makes TransactionMiddleware roll back the payment and the new expiry time.
        if (!await ticketLockService.TryExtendAsync(booking.TicketId, booking.Id, holdDuration))
        {
            throw new TicketingException.BookingExpiredException();
        }

        var idempotencyKey = $"{booking.Id}:{previousAttempts + 1}";
        payment.ProviderPaymentId = await paymentGateway.CreatePaymentAsync(
            new PaymentGatewayRequest(idempotencyKey, payment.Amount, request.PaymentToken), cancellationToken);

        return Result.Success(new Response.PayBookingResponse(payment.Id, payment.Status.Name));
    }

    public async Task<Result> HandleWebhook(byte[] body, string? signature, CancellationToken cancellationToken = default)
    {
        if (!webhookSigner.IsValid(body, signature))
        {
            throw new InvalidWebhookSignatureException();
        }

        var webhook = ParseWebhook(body);

        // The webhook can arrive before PayBooking commits. A 404 makes the gateway send it again.
        var payment = await unitOfWork.PaymentRepository.FindSingleAsync(
            payment => payment.ProviderPaymentId == webhook.ProviderPaymentId, cancellationToken, payment => payment.Booking)
            ?? throw new TicketingException.PaymentNotFoundException(webhook.ProviderPaymentId);

        if (payment.Status != PaymentStatus.Pending)
        {
            return Result.Success();
        }

        if (webhook.Status == PaymentWebhookFormat.Failed)
        {
            payment.Status = PaymentStatus.Failed;
            return Result.Success();
        }

        // Do not throw when the ticket cannot be given: an error status would roll back the record of the received money.
        var isConfirmed = await TryConfirmBookingAsync(payment.Booking, cancellationToken);
        payment.Status = isConfirmed ? PaymentStatus.Succeeded : PaymentStatus.RefundRequired;
        return Result.Success();
    }

    private static void EnsureBookingCanBePaid(Booking booking)
    {
        if (booking.Status != BookingStatus.Pending)
        {
            throw new TicketingException.BookingNotPendingException();
        }

        if (booking.ExpiresAtUtc <= DateTime.UtcNow)
        {
            throw new TicketingException.BookingExpiredException();
        }

        if (booking.Ticket.Status == TicketStatus.Booked)
        {
            throw new TicketingException.TicketSoldException();
        }
    }

    private async Task<int> CountPreviousAttemptsAsync(Guid bookingId, CancellationToken cancellationToken)
    {
        var statuses = await unitOfWork.PaymentRepository.FindAll(payment => payment.BookingId == bookingId)
            .Select(payment => payment.Status)
            .ToListAsync(cancellationToken);

        if (statuses.Contains(PaymentStatus.Pending))
        {
            throw new TicketingException.PaymentInProgressException();
        }

        if (statuses.Count >= MaxPaymentAttempts)
        {
            throw new TicketingException.PaymentAttemptsExceededException();
        }

        return statuses.Count;
    }

    private Command.PaymentWebhook ParseWebhook(byte[] body)
    {
        Command.PaymentWebhook? webhook;
        try
        {
            webhook = JsonSerializer.Deserialize<Command.PaymentWebhook>(body, JsonSerializerOptions.Web);
        }
        catch (JsonException)
        {
            throw new TicketingException.InvalidPaymentWebhookException();
        }

        if (webhook is null || !webhookValidator.Validate(webhook).IsValid)
        {
            throw new TicketingException.InvalidPaymentWebhookException();
        }

        return webhook;
    }

    private async Task<bool> TryConfirmBookingAsync(Booking booking, CancellationToken cancellationToken)
    {
        if (booking.Status != BookingStatus.Pending)
        {
            return false;
        }

        var lockOwner = await ticketLockService.GetOwnerAsync(booking.TicketId);
        var isHeldByAnotherBooking = lockOwner.HasValue && lockOwner.Value != booking.Id;
        if (isHeldByAnotherBooking)
        {
            return false;
        }

        // Redis can lose its data, so this SQL update has the final say on who gets the ticket.
        if (!await unitOfWork.TicketRepository.TryMarkBookedAsync(booking.TicketId, cancellationToken))
        {
            return false;
        }

        booking.Status = BookingStatus.Confirmed;
        return true;
    }
}
