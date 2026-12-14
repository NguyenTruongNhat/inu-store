using INuStore.Contract.Abstractions.Share;

namespace INuStore.Contract.Service.V1.Notification;

public static class Query
{
    public sealed record GetNotifications(
        int PageIndex = PagedResult<Response.NotificationListItem>.DefaultPageIndex,
        int PageSize = PagedResult<Response.NotificationListItem>.DefaultPageSize);

    public sealed record GetNotificationById(Guid NotificationId);
}
