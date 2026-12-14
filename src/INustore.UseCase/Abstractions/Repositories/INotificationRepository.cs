using INuStore.Domain.Entities;
using INuStore.Domain.Enums;

namespace INuStore.UseCase.Abstractions.Repositories;

public interface INotificationRepository
{
    void Add(Notification notification);

    IQueryable<Notification> FindAll();

    Task<Notification?> FindByIdAsync(Guid notificationId, CancellationToken cancellationToken = default);

    Task<List<Notification>> GetDueAsync(
        NotificationChannel channel,
        DateTime nowUtc,
        int batchSize,
        CancellationToken cancellationToken = default);
}
