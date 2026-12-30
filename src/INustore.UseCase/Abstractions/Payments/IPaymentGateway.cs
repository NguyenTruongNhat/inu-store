namespace INuStore.UseCase.Abstractions.Payments;

public interface IPaymentGateway
{
    // Returns the provider's payment ID. The result of the payment arrives later through the webhook.
    Task<string> CreatePaymentAsync(PaymentGatewayRequest request, CancellationToken cancellationToken = default);
}

public sealed record PaymentGatewayRequest(string IdempotencyKey, decimal Amount, string PaymentToken);
