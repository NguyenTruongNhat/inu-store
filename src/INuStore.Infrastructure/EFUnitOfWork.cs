using INuStore.Domain.Entities.Files;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Abstractions.Repositories;
using INuStore.UseCase.Abstractions.UnitOfWork;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace INuStore.Infrastructure;

public class EFUnitOfWork : IUnitOfWork
{
    private readonly ApplicationDbContext _context;

    public IUserRepository UserRepository { get; }
    public IRoleRepository RoleRepository { get; }
    public IPermissionRepository PermissionRepository { get; }
    public INotificationRepository NotificationRepository { get; }
    public IApplicationParameterRepository ApplicationParameterRepository { get; }
    public IStoredFileRepository StoredFileRepository { get; }
    public IVenueRepository VenueRepository { get; }
    public IPerformerRepository PerformerRepository { get; }
    public IEventRepository EventRepository { get; }
    public ITicketRepository TicketRepository { get; }
    public IBookingRepository BookingRepository { get; }
    public IPaymentRepository PaymentRepository { get; }

    public EFUnitOfWork(ApplicationDbContext context, IUserRepository userRepository, IRoleRepository roleRepository,
        IPermissionRepository permissionRepository, INotificationRepository notificationRepository,
        IApplicationParameterRepository applicationParameterRepository, IStoredFileRepository storedFileRepository,
        IVenueRepository venueRepository, IPerformerRepository performerRepository, IEventRepository eventRepository,
        ITicketRepository ticketRepository, IBookingRepository bookingRepository,
        IPaymentRepository paymentRepository)
    {
        _context = context;
        UserRepository = userRepository;
        RoleRepository = roleRepository;
        PermissionRepository = permissionRepository;
        NotificationRepository = notificationRepository;
        ApplicationParameterRepository = applicationParameterRepository;
        StoredFileRepository = storedFileRepository;
        VenueRepository = venueRepository;
        PerformerRepository = performerRepository;
        EventRepository = eventRepository;
        TicketRepository = ticketRepository;
        BookingRepository = bookingRepository;
        PaymentRepository = paymentRepository;
    }

    public async Task SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException exception)
        {
            throw new ConcurrencyConflictException(exception);
        }
        catch (DbUpdateException exception) when (IsDuplicateStoredFile(exception))
        {
            throw new FileConfirmationConflictException(exception);
        }
    }

    async ValueTask IAsyncDisposable.DisposeAsync()
        => await _context.DisposeAsync();

    private static bool IsDuplicateStoredFile(DbUpdateException exception)
        => exception is { InnerException: SqlException { Number: 2627 }, Entries: [{ Entity: StoredFile }] };
}
