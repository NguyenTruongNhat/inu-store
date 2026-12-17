using INuStore.Domain.Entities.Identity;

namespace INuStore.UseCase.Abstractions.Repositories;

public interface IUserRepository : IRepositoryBase<User, int>
{
    Task<bool> ExistsByUserNameAsync(string userName, CancellationToken cancellationToken = default);
    Task<bool> ExistsByEmailAsync(string email, CancellationToken cancellationToken = default);
    Task<int> CountByEmailForUpdateAsync(string email, int? excludedUserId, CancellationToken cancellationToken = default);

    Task<User?> GetUserByUserNameAsync(string userName, CancellationToken cancellationToken = default);
    Task<IReadOnlyDictionary<int, string>> GetUserNamesByIdsAsync(
        IReadOnlyCollection<int> userIds, CancellationToken cancellationToken = default);
    Task<User?> GetUserWithRolesAsync(int userId, CancellationToken cancellationToken = default);

    Task<bool> ExistsAsync(int userId, CancellationToken cancellationToken = default);

    void AddUserRole(UserRole userRole);

    void RemoveUserRole(UserRole userRole);
    Task<bool> TryMarkFirstLoginAsync(int userId, DateTime firstLoggedInAtUtc, CancellationToken cancellationToken = default);
}
