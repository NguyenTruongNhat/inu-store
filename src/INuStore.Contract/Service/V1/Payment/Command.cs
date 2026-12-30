namespace INuStore.Contract.Service.V1.Payment;

public static class Command
{
    public sealed record PayBooking(Guid BookingId, string PaymentToken);

    public sealed record PaymentWebhook(string ProviderPaymentId, string Status);
}
