using ApiGateway.DependencyInjection.Extensions;
using FluentValidation;
using INuStore.API.Authorization;
using INuStore.API.Middlewares;
using INuStore.API.Models;
using INuStore.Infrastructure.Interceptors;
using INuStore.UseCase.Abstractions.Security;
using Microsoft.AspNetCore.Mvc.Versioning;

namespace INuStore.API.DependencyInjection.Extensions;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddApi(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddTransient<ExceptionHandlingMiddleware>();
        services.AddScoped<TransactionMiddleware>();
        services.AddScoped<IValidator<UserImportForm>, UserImportFormValidator>();

        services.AddControllers();
        services.AddOpenApi();
        services.AddApiVersioning(options =>
        {
            options.ApiVersionReader = new UrlSegmentApiVersionReader();
        });

        services.AddSwagger();

        services.AddJwtAuthenticationApi(configuration);
        services.AddAuthorizationApi();

        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUser, CurrentUser>();
        services.AddSingleton<IAuditUserAccessor, HttpAuditUserAccessor>();


        return services;
    }
}
