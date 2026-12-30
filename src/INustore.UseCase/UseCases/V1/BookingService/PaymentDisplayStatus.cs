using INuStore.Domain.Enums;

namespace INuStore.UseCase.UseCases.V1.BookingService;

// A booking can have several payment attempts. This picks the one that matters most to the customer.
internal static class PaymentDisplayStatus
{
    private static readonly PaymentStatus[] ByImportance =
        [PaymentStatus.Pending, PaymentStatus.RefundRequired, PaymentStatus.Succeeded, PaymentStatus.Failed];

    public static string? Get(List<PaymentStatus> attempts)
        => ByImportance.FirstOrDefault(attempts.Contains)?.Name;
}
