namespace INuStore.UseCase.Abstractions.Payments;

public interface IPaymentWebhookSigner
{
    string Sign(byte[] body);
    bool IsValid(byte[] body, string? signature);
}
