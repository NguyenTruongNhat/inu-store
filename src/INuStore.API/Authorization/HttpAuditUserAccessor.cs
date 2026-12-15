using INuStore.Infrastructure.Interceptors;
using INuStore.UseCase.Abstractions.Security;

namespace INuStore.API.Authorization;

public sealed class HttpAuditUserAccessor(IHttpContextAccessor httpContextAccessor) : IAuditUserAccessor
{
    public int? GetUserId()
    {
        var httpContext = httpContextAccessor.HttpContext;
        return httpContext?.RequestServices.GetRequiredService<ICurrentUser>().UserId;
    }
}
