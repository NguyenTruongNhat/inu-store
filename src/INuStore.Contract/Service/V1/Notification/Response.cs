namespace INuStore.Contract.Service.V1.Notification;

public static class Response
{
    public sealed record NotificationListItem(
        Guid Id,
        int UserId,
        string EventType,
        string Channel,
        string Recipient,
        string? Subject,
        string Status,
        int AttemptCount,
        DateTime CreatedAtUtc);

    public sealed record NotificationDetail(
        Guid Id,
        int UserId,
        string EventType,
        string Channel,
        string Recipient,
        string? Subject,
        string Body,
        string Status,
        int AttemptCount,
        DateTime NextAttemptAtUtc,
        DateTime CreatedAtUtc,
        DateTime? SentAtUtc,
        string? ProviderMessageId);

    public sealed record GetNotificationByIdResponse(NotificationDetail Notification);
}
