namespace INuStore.UseCase.Abstractions.Payments;

public static class PaymentWebhookFormat
{
    public const string SignatureHeader = "X-Payment-Signature";
    public const string Succeeded = "succeeded";
    public const string Failed = "failed";
}
