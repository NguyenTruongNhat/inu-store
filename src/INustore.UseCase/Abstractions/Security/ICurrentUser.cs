namespace INuStore.UseCase.Abstractions.Security;

public interface ICurrentUser
{
    bool IsAuthenticated { get; }

    int? UserId { get; }

    string? UserName { get; }

    string? Email { get; }

    IReadOnlyList<string> Roles { get; }

    IReadOnlyList<string> Permissions { get; }
}
