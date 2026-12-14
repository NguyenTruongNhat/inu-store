namespace INuStore.Contract.Service.V1.Notification;

public static class Command
{
    public sealed record UpdateNotificationBody(Guid NotificationId, string Body);
}
