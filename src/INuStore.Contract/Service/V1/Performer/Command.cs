namespace INuStore.Contract.Service.V1.Performer;

public static class Command
{
    public sealed record CreatePerformer(string Name, string? Description);
}
