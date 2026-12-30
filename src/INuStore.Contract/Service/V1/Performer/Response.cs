namespace INuStore.Contract.Service.V1.Performer;

public static class Response
{
    public sealed record PerformerResponse(int Id, string Name, string? Description);

    public sealed record GetAllPerformersResponse(List<PerformerResponse> Performers);
}
