using FluentValidation;
using INuStore.UseCase.Abstractions.Notifications;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.EmailTemplates;
using INuStore.UseCase.UseCases.V1.ApplicationParameterService;
using INuStore.UseCase.UseCases.V1.AuthService;
using INuStore.UseCase.UseCases.V1.BookingService;
using INuStore.UseCase.UseCases.V1.EventService;
using INuStore.UseCase.UseCases.V1.FileService;
using INuStore.UseCase.UseCases.V1.MediaManagementService;
using INuStore.UseCase.UseCases.V1.NotificationService;
using INuStore.UseCase.UseCases.V1.PaymentService;
using INuStore.UseCase.UseCases.V1.PerformerService;
using INuStore.UseCase.UseCases.V1.PermissionService;
using INuStore.UseCase.UseCases.V1.RoleService;
using INuStore.UseCase.UseCases.V1.TicketService;
using INuStore.UseCase.UseCases.V1.UserService;
using INuStore.UseCase.UseCases.V1.VenueService;
using Microsoft.Extensions.DependencyInjection;

namespace INuStore.UseCase.DependencyInjection.Extensions;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddUseCase(this IServiceCollection services)
    {
        services.AddAppServices();
        services.AddAppValidators();
        services.AddAppMappings();

        return services;
    }

    public static IServiceCollection AddAppServices(this IServiceCollection services)
    => services.AddScoped<IUserService, UserService>()
               .AddScoped<UserImportService>()
               .AddScoped<IRoleService, RoleService>()
               .AddScoped<IPermissionService, PermissionService>()
               .AddScoped<IApplicationParameterService, ApplicationParameterService>()
               .AddTransient<IAuthService, AuthService>()
               .AddScoped<FirstLoginNotificationService>()
               .AddScoped<INotificationService, NotificationService>()
               .AddScoped<IMediaManagementService, MediaManagementService>()
               .AddScoped<IEmailTemplateRenderer, EmailTemplateRenderer>()
               .AddScoped<IFileService, FileService>()
               .AddScoped<IMultipartUploadService, MultipartUploadService>()
               .AddScoped<IVenueService, VenueService>()
               .AddScoped<IPerformerService, PerformerService>()
               .AddScoped<IEventService, EventService>()
               .AddScoped<ITicketService, TicketService>()
               .AddScoped<IBookingService, BookingService>()
               .AddScoped<IPaymentService, PaymentService>()
        ;

    public static IServiceCollection AddAppMappings(this IServiceCollection services)
    => services.AddAutoMapper(UseCase.AssemblyReference.Assembly);

    public static IServiceCollection AddAppValidators(this IServiceCollection services)
    => services.AddValidatorsFromAssembly(UseCase.AssemblyReference.Assembly, includeInternalTypes: true);

    public static IServiceCollection AddNotificationWorkerUseCase(
        this IServiceCollection services)
        => services.AddScoped<PendingNotificationService>();
}
