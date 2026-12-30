using INuStore.Domain.Enums;

namespace INuStore.UseCase.UseCases.V1.BookingService;

// "Expired" is calculated from the hold time when reading and is never stored.
internal static class BookingDisplayStatus
{
    public const string Pending = nameof(BookingStatus.Pending);
    public const string Expired = "Expired";

    public static readonly string[] All = [.. BookingStatus.List.Select(status => status.Name), Expired];

    public static string Get(BookingStatus status, DateTime expiresAtUtc, DateTime utcNow)
    {
        var isExpired = status == BookingStatus.Pending && expiresAtUtc <= utcNow;
        return isExpired ? Expired : status.Name;
    }
}
