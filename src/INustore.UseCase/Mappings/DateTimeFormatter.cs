using System.Globalization;
using INuStore.UseCase.Constants;

namespace INuStore.UseCase.Mappings;

internal static class DateTimeFormatter
{
    public static string? Format(DateTime? utcValue, string timeZoneId)
    {
        if (utcValue is not { } value)
        {
            return null;
        }

        var timeZone = TimeZoneInfo.FindSystemTimeZoneById(timeZoneId);
        var utc = DateTime.SpecifyKind(value, DateTimeKind.Utc);
        var localTime = TimeZoneInfo.ConvertTimeFromUtc(utc, timeZone);
        return localTime.ToString(DateTimeDisplayDefaults.DisplayFormat, CultureInfo.InvariantCulture);
    }
}
