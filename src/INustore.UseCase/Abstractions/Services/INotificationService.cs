using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Notification;

namespace INuStore.UseCase.Abstractions.Services;

public interface INotificationService
{
    Task<Result<PagedResult<Response.NotificationListItem>>> GetNotifications(
        Query.GetNotifications request, CancellationToken cancellationToken = default);

    Task<Result<Response.GetNotificationByIdResponse>> GetNotificationById(
        Query.GetNotificationById request, CancellationToken cancellationToken = default);

    Task<Result> UpdateNotificationBody(
        Command.UpdateNotificationBody request, CancellationToken cancellationToken = default);
}
