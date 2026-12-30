using INuStore.UseCase.Abstractions.Repositories;

namespace INuStore.UseCase.Abstractions.UnitOfWork;

public interface IUnitOfWork : IAsyncDisposable
{
    IUserRepository UserRepository { get; }
    IRoleRepository RoleRepository { get; }

    IPermissionRepository PermissionRepository { get; }

    INotificationRepository NotificationRepository { get; }
    IApplicationParameterRepository ApplicationParameterRepository { get; }
    IStoredFileRepository StoredFileRepository { get; }
    IVenueRepository VenueRepository { get; }
    IPerformerRepository PerformerRepository { get; }
    IEventRepository EventRepository { get; }
    ITicketRepository TicketRepository { get; }
    IBookingRepository BookingRepository { get; }
    IPaymentRepository PaymentRepository { get; }

    Task SaveChangesAsync(CancellationToken cancellationToken = default);
}
