namespace INuStore.Infrastructure.Payments;

public sealed record FakePayment(string ProviderPaymentId, bool IsSuccessful);
