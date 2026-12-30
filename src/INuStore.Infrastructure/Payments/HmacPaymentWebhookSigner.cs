using System.Security.Cryptography;
using System.Text;
using INuStore.Infrastructure.DependencyInjection.Options;
using INuStore.UseCase.Abstractions.Payments;
using Microsoft.Extensions.Options;

namespace INuStore.Infrastructure.Payments;

public sealed class HmacPaymentWebhookSigner(IOptions<PaymentOptions> options) : IPaymentWebhookSigner
{
    private readonly byte[] _secret = Encoding.UTF8.GetBytes(options.Value.WebhookSecret);

    public string Sign(byte[] body) => Convert.ToHexStringLower(HMACSHA256.HashData(_secret, body));

    public bool IsValid(byte[] body, string? signature)
    {
        if (string.IsNullOrEmpty(signature))
        {
            return false;
        }

        // A fixed-time comparison does not reveal how many characters were correct.
        return CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(Sign(body)), Encoding.UTF8.GetBytes(signature));
    }
}
