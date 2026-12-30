using INuStore.UseCase.Abstractions.Caching;
using StackExchange.Redis;

namespace INuStore.Infrastructure.Caching;

public sealed class RedisTicketLockService(IConnectionMultiplexer connection) : ITicketLockService
{
    // Compare and delete in one step, so an old booking cannot remove the lock of a newer one.
    private const string ReleaseScript = """
        if redis.call('GET', KEYS[1]) == ARGV[1] then
            return redis.call('DEL', KEYS[1])
        end
        return 0
        """;

    private const string ExtendScript = """
        if redis.call('GET', KEYS[1]) == ARGV[1] then
            return redis.call('PEXPIRE', KEYS[1], ARGV[2])
        end
        return 0
        """;

    private readonly IDatabase _database = connection.GetDatabase();

    public Task<bool> TryAcquireAsync(int ticketId, Guid bookingId, TimeSpan duration)
        => _database.StringSetAsync(GetKey(ticketId), GetValue(bookingId), duration, When.NotExists);

    public async Task<bool> TryExtendAsync(int ticketId, Guid bookingId, TimeSpan duration)
    {
        var durationInMilliseconds = (long)duration.TotalMilliseconds;
        var result = await _database.ScriptEvaluateAsync(
            ExtendScript, [GetKey(ticketId)], [GetValue(bookingId), durationInMilliseconds]);

        return (int)result == 1;
    }

    public async Task<Guid?> GetOwnerAsync(int ticketId)
    {
        var owner = await _database.StringGetAsync(GetKey(ticketId));
        return owner.HasValue ? Guid.Parse(owner.ToString()) : null;
    }

    public Task ReleaseAsync(int ticketId, Guid bookingId)
        => _database.ScriptEvaluateAsync(ReleaseScript, [GetKey(ticketId)], [GetValue(bookingId)]);

    public async Task<HashSet<int>> GetHeldTicketIdsAsync(IReadOnlyList<int> ticketIds)
    {
        var heldTicketIds = new HashSet<int>();
        if (ticketIds.Count == 0)
        {
            return heldTicketIds;
        }

        var keys = ticketIds.Select(GetKey).ToArray();
        var owners = await _database.StringGetAsync(keys);
        for (var index = 0; index < owners.Length; index++)
        {
            if (owners[index].HasValue)
            {
                heldTicketIds.Add(ticketIds[index]);
            }
        }

        return heldTicketIds;
    }

    private static RedisKey GetKey(int ticketId) => $"ticket-lock:{ticketId}";

    private static RedisValue GetValue(Guid bookingId) => bookingId.ToString("N");
}
