using System.Security.Claims;
using INuStore.UseCase.Abstractions.Security;

namespace INuStore.API.Authorization;

public sealed class CurrentUser(IHttpContextAccessor httpContextAccessor) : ICurrentUser
{
    private ClaimsPrincipal? AuthenticatedUser
    {
        get
        {
            var user = httpContextAccessor.HttpContext?.User;

            return user?.Identity?.IsAuthenticated == true ? user : null;
        }
    }

    public bool IsAuthenticated => AuthenticatedUser is not null;

    public int? UserId
    {
        get
        {
            var value = AuthenticatedUser?.FindFirstValue(ClaimTypes.NameIdentifier);

            return int.TryParse(value, out var userId) && userId > 0 ? userId : null;
        }
    }

    public string? UserName => AuthenticatedUser?.FindFirstValue(ClaimTypes.Name);

    public string? Email => AuthenticatedUser?.FindFirstValue(ClaimTypes.Email);

    public IReadOnlyList<string> Roles => GetClaimValues(ClaimTypes.Role);

    public IReadOnlyList<string> Permissions => GetClaimValues(CustomClaimTypes.Permissions);

    private IReadOnlyList<string> GetClaimValues(string claimType)
    {
        return AuthenticatedUser?.FindAll(claimType).Select(claim => claim.Value).ToArray()
            ?? Array.Empty<string>();
    }
}
