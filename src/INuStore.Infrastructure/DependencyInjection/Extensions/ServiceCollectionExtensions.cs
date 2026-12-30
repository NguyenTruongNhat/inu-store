using System.Threading.Channels;
using Amazon;
using Amazon.S3;
using Amazon.SimpleEmailV2;
using INuStore.Domain.Entities.Files;
using INuStore.Infrastructure.Authentication;
using INuStore.Infrastructure.Caching;
using INuStore.Infrastructure.DependencyInjection.Options;
using INuStore.Infrastructure.Interceptors;
using INuStore.Infrastructure.Notifications;
using INuStore.Infrastructure.Payments;
using INuStore.Infrastructure.Repositories;
using INuStore.Infrastructure.Security;
using INuStore.Infrastructure.Storage;
using INuStore.UseCase.Abstractions.Caching;
using INuStore.UseCase.Abstractions.Notifications;
using INuStore.UseCase.Abstractions.Payments;
using INuStore.UseCase.Abstractions.Repositories;
using INuStore.UseCase.Abstractions.Security;
using INuStore.UseCase.Abstractions.Storage;
using INuStore.UseCase.Abstractions.UnitOfWork;
using INuStore.UseCase.UseCases.V1.BookingService;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.StackExchangeRedis;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using StackExchange.Redis;



namespace INuStore.Infrastructure.DependencyInjection.Extensions;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.ConfigureSqlServerRetryOptions(configuration.GetSection(nameof(SqlServerRetryOptions)));

        services.AddSqlConfiguration();
        services.AddHealthCheckConfiguration();
        services.AddRepositoryBaseConfiguration();
        services.AddInfrastructureService(configuration);
        services.AddRedisInfrastructure(configuration);
        services.AddPaymentInfrastructure(configuration);

        return services;
    }

    public static void AddSqlConfiguration(this IServiceCollection services)
    {
        services.AddSingleton(provider => new AuditSaveChangesInterceptor(provider.GetService<IAuditUserAccessor>()));

        services.AddDbContextPool<DbContext, ApplicationDbContext>((provider, builder) =>
        {
            var configuration = provider.GetRequiredService<IConfiguration>();
            var options = provider.GetRequiredService<IOptionsMonitor<SqlServerRetryOptions>>();

            #region ============== SQL-SERVER-STRATEGY-DbContext 1 ==============
            //builder
            //.EnableDetailedErrors(true)
            //.EnableSensitiveDataLogging(true)
            //.UseLazyLoadingProxies(true)
            //.UseSqlServer(
            //    connectionString: configuration.GetConnectionString("ConnectionStrings")
            //    ,
            //    sqlServerOptionsAction: optionsBuilder
            //            => optionsBuilder.ExecutionStrategy(
            //                    dependencies => new SqlServerRetryingExecutionStrategy(
            //                        dependencies: dependencies,
            //                        maxRetryCount: options.CurrentValue.MaxRetryCount,
            //                        maxRetryDelay: options.CurrentValue.MaxRetryDelay,
            //                        errorNumbersToAdd: options.CurrentValue.ErrorNumbersToAdd))
            //                .MigrationsAssembly(typeof(ApplicationDbContext).Assembly.GetName().Name));

            #endregion

            #region ============== SQL-SERVER-STRATEGY- UnitOfWork 2 ==============
            builder
            .AddInterceptors(provider.GetRequiredService<AuditSaveChangesInterceptor>())
            .EnableDetailedErrors(true)
            .EnableSensitiveDataLogging(true) // need to be disabled in production for security reasons
            //.UseLazyLoadingProxies(false)
            .UseSqlServer(
                connectionString: configuration.GetConnectionString("ConnectionStrings"),
                sqlServerOptionsAction: optionsBuilder
                            => optionsBuilder.MigrationsAssembly(typeof(ApplicationDbContext).Assembly.GetName().Name));
            #endregion
        });
    }

    public static void AddHealthCheckConfiguration(this IServiceCollection services)
    {
        services.AddHealthChecks()
            .AddDbContextCheck<DbContext>(
                name: "sqlserver",
                failureStatus: HealthStatus.Unhealthy,
                tags: ["ready"]);

        services.PostConfigure<HealthCheckServiceOptions>(options =>
        {
            options.Registrations.Single(registration => registration.Name == "sqlserver")
                .Timeout = TimeSpan.FromSeconds(5);
        });
    }

    public static OptionsBuilder<SqlServerRetryOptions> ConfigureSqlServerRetryOptions(this IServiceCollection services, IConfigurationSection section)
    => services
        .AddOptions<SqlServerRetryOptions>()
        .Bind(section)
        .ValidateDataAnnotations()
        .ValidateOnStart();


    public static void AddRepositoryBaseConfiguration(this IServiceCollection services)
    {
        services.AddTransient(typeof(IUnitOfWork), typeof(EFUnitOfWork));
        services.AddTransient(typeof(IRepositoryBase<,>), typeof(RepositoryBase<,>));

        services.AddTransient<IUserRepository, UserRepository>();
        services.AddTransient<IRoleRepository, RoleRepository>();
        services.AddTransient<IPermissionRepository, PermissionRepository>();
        services.AddTransient<INotificationRepository, NotificationRepository>();
        services.AddTransient<IApplicationParameterRepository, ApplicationParameterRepository>();
        services.AddTransient<IStoredFileRepository, StoredFileRepository>();
        services.AddTransient<IVenueRepository, VenueRepository>();
        services.AddTransient<IPerformerRepository, PerformerRepository>();
        services.AddTransient<IEventRepository, EventRepository>();
        services.AddTransient<ITicketRepository, TicketRepository>();
        services.AddTransient<IBookingRepository, BookingRepository>();
        services.AddTransient<IPaymentRepository, PaymentRepository>();

    }

    public static void AddInfrastructureService(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddTransient<IPasswordHasher, BCryptPasswordHasher>()
                .AddTransient<IJwtTokenService, JwtTokenService>()
                .AddTransient<ICacheService, CacheService>()
                .AddKeyedTransient<IFileStorage>(FileStorageProvider.Local, (serviceProvider, _) =>
                {
                    var environment = serviceProvider.GetRequiredService<IHostEnvironment>();
                    var relativePath = configuration["FileStorage:Local:RootPath"] ?? "App_Data/uploads";

                    var rootPath = Path.GetFullPath(relativePath, environment.ContentRootPath);
                    return new LocalFileStorage(rootPath);
                })
                .AddTransient<IMultipartFileStorage>(provider => provider.GetRequiredService<S3FileStorage>());
        ;

        // Add S3 file storage configuration
        var s3Section = configuration.GetSection(S3StorageOptions.SectionName);
        services.AddOptions<S3StorageOptions>().Bind(s3Section).ValidateDataAnnotations();

        services.AddSingleton<IAmazonS3>(provider =>
        {
            var options = provider.GetRequiredService<IOptions<S3StorageOptions>>().Value;

            return new AmazonS3Client(options.AccessKeyId, options.SecretAccessKey, RegionEndpoint.GetBySystemName(options.Region));
        });

        services.AddTransient<S3FileStorage>();
        services.AddKeyedTransient<IFileStorage>(FileStorageProvider.S3,
            (provider, _) => provider.GetRequiredService<S3FileStorage>());
        services.AddTransient<IFileStorage>(
            provider => provider.GetRequiredKeyedService<IFileStorage>(FileStorageProvider.Local));
        services.AddTransient<IFileStorage>(
            provider => provider.GetRequiredKeyedService<IFileStorage>(FileStorageProvider.S3));
        services.AddTransient<Func<FileStorageProvider, IFileStorage?>>(
            provider => storageProvider => provider.GetKeyedService<IFileStorage>(storageProvider));
        services.AddTransient<Func<IPresignedFileStorage>>(
            provider => provider.GetRequiredService<IPresignedFileStorage>);
        services.AddTransient<IPresignedFileStorage>(provider => provider.GetRequiredService<S3FileStorage>());
    }

    public static void AddRedisInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSingleton<IConnectionMultiplexer>(_ =>
        {
            var connectionString = configuration.GetConnectionString("Redis")
                ?? throw new InvalidOperationException("The Redis connection string is missing.");

            // Keep retrying in the background when Redis is not available at startup.
            var options = ConfigurationOptions.Parse(connectionString);
            options.AbortOnConnectFail = false;
            return ConnectionMultiplexer.Connect(options);
        });

        // The cache and the ticket locks share one connection.
        services.AddStackExchangeRedisCache(_ => { });
        services.AddOptions<RedisCacheOptions>()
            .Configure<IConnectionMultiplexer>((options, connection) =>
                options.ConnectionMultiplexerFactory = () => Task.FromResult(connection));

        services.AddSingleton<ITicketLockService, RedisTicketLockService>();

        services.AddOptions<TicketingOptions>()
            .Bind(configuration.GetSection(TicketingOptions.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();
    }


    public static void AddPaymentInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<PaymentOptions>()
            .Bind(configuration.GetSection(PaymentOptions.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services.AddHttpClient();
        services.AddSingleton<IPaymentWebhookSigner, HmacPaymentWebhookSigner>();

        services.AddSingleton(Channel.CreateUnbounded<FakePayment>());
        services.AddSingleton<IPaymentGateway, FakePaymentGateway>();
        services.AddHostedService<FakePaymentWebhookSender>();
    }

    public static IServiceCollection AddNotificationWorkerInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.ConfigureSqlServerRetryOptions(configuration.GetSection(nameof(SqlServerRetryOptions)));

        services.AddSqlConfiguration();
        services.AddRepositoryBaseConfiguration();


        services.AddTransient<ResendEmailSender>();
        services.AddTransient<SesEmailSender>();
        services.AddTransient<IEmailSender, ConfigurableEmailSender>();

        services.AddOptions<ResendOptions>()
                .Bind(configuration.GetSection(ResendOptions.SectionName))
                .ValidateDataAnnotations();

        services.AddOptions<SesOptions>()
                .Bind(configuration.GetSection(SesOptions.SectionName))
                .ValidateDataAnnotations();

        services.AddSingleton<IAmazonSimpleEmailServiceV2>(provider =>
        {
            var options = provider.GetRequiredService<IOptions<SesOptions>>().Value;

            return new AmazonSimpleEmailServiceV2Client(
                options.AccessKeyId,
                options.SecretAccessKey,
                RegionEndpoint.GetBySystemName(options.Region));
        });
        return services;
    }


}
