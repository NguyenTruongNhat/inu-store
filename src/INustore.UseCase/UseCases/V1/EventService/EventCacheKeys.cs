namespace INuStore.UseCase.UseCases.V1.EventService;

internal static class EventCacheKeys
{
    public static string GetDetailKey(int eventId) => $"event:{eventId}";
}
