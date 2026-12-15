namespace INuStore.Infrastructure.Interceptors;

public interface IAuditUserAccessor
{
    int? GetUserId();
}
