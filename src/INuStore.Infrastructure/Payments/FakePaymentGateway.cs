using System.Threading.Channels;
using INuStore.UseCase.Abstractions.Payments;

namespace INuStore.Infrastructure.Payments;

// For learning only: anyone who sends "tok_success" gets a ticket. Replace this before taking real payments.
public sealed class FakePaymentGateway(Channel<FakePayment> payments) : IPaymentGateway
{
    private const string SuccessToken = "tok_success";

    public async Task<string> CreatePaymentAsync(PaymentGatewayRequest request, CancellationToken cancellationToken = default)
    {
        // The same idempotency key always gives the same payment.
        var providerPaymentId = $"fake_{request.IdempotencyKey}";
        var isSuccessful = request.PaymentToken == SuccessToken;

        await payments.Writer.WriteAsync(new FakePayment(providerPaymentId, isSuccessful), cancellationToken);
        return providerPaymentId;
    }
}
