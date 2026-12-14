namespace INuStore.Domain.Exceptions;

public static class NotificationException
{
    public sealed class NotificationNotFoundException(Guid notificationId)
        : NotFoundException($"Notification '{notificationId}' was not found.");

    public sealed class NotificationNotPendingException()
        : ConflictException("Only pending notifications can be edited.");
}
