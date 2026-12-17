using INuStore.Domain.Entities.Identity;
using INuStore.UseCase.Abstractions.Repositories;
using Microsoft.EntityFrameworkCore;

namespace INuStore.Infrastructure.Repositories;

public sealed class UserRepository : RepositoryBase<User, int>, IUserRepository
{
    private readonly ApplicationDbContext _context;

    public UserRepository(ApplicationDbContext context) : base(context)
    {
        _context = context;
    }

    public Task<bool> ExistsByUserNameAsync(string userName, CancellationToken cancellationToken = default)
        => _context.Users.AnyAsync(user => user.UserName == userName, cancellationToken);

    public Task<bool> ExistsByEmailAsync(string email, CancellationToken cancellationToken = default)
        => _context.Users.AnyAsync(user => user.Email == email, cancellationToken);

    public Task<int> CountByEmailForUpdateAsync(string email, int? excludedUserId, CancellationToken cancellationToken = default)
    {
        if (_context.Database.CurrentTransaction is null)
        {
            throw new InvalidOperationException("Checking the email account limit requires an active transaction.");
        }

        // Keep update/range locks until the caller saves and commits, including an empty email range.
        return _context.Database.SqlQuery<int>($"""
            SELECT COUNT(*) AS [Value]
            FROM [Users] WITH (UPDLOCK, HOLDLOCK)
            WHERE [Email] = {email}
                AND ({excludedUserId} IS NULL OR [Id] <> {excludedUserId})
            """).SingleAsync(cancellationToken);
    }

    public Task<User?> GetUserByUserNameAsync(string userName, CancellationToken cancellationToken = default)
        => _context.Users
            .AsTracking()
            .Include(user => user.UserRoles)
                .ThenInclude(userRole => userRole.Role)
            .SingleOrDefaultAsync(user => user.UserName == userName, cancellationToken);

    public async Task<IReadOnlyDictionary<int, string>> GetUserNamesByIdsAsync(
        IReadOnlyCollection<int> userIds, CancellationToken cancellationToken = default)
    {
        if (userIds.Count == 0)
        {
            return new Dictionary<int, string>();
        }

        var distinctIds = userIds.Distinct().ToArray();
        return await FindAll(user => distinctIds.Contains(user.Id))
            .Select(user => new { user.Id, user.UserName })
            .ToDictionaryAsync(user => user.Id, user => user.UserName, cancellationToken);
    }

    public Task<User?> GetUserWithRolesAsync(int userId, CancellationToken cancellationToken = default)
    {
        return _context.Users
            .AsNoTracking()
            .Include(u => u.UserRoles)
                .ThenInclude(ur => ur.Role)
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);
    }

    public Task<bool> ExistsAsync(int userId, CancellationToken cancellationToken = default)
        => _context.Users.AnyAsync(user => user.Id == userId, cancellationToken);

    public void RemoveUserRole(UserRole userRole)
    {
        _context.UserRoles.Remove(userRole);
    }

    public void AddUserRole(UserRole userRole)
    {
        _context.UserRoles.Add(userRole);
    }

    public async Task<bool> TryMarkFirstLoginAsync(int userId, DateTime firstLoggedInAtUtc, CancellationToken cancellationToken = default)
    {
        if (_context.Database.CurrentTransaction is null)
        {
            throw new InvalidOperationException(
                "Marking first login requires an active transaction.");
        }

        var affectedRows = await _context.Users
            .Where(user =>
                user.Id == userId
                && user.CreatedAtUtc != null
                && user.FirstLoggedInAtUtc == null)
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(
                    user => user.FirstLoggedInAtUtc,
                    (DateTime?)firstLoggedInAtUtc),
                cancellationToken);

        return affectedRows == 1;
    }
}
