namespace INuStore.Contract.Service.V1.Role;

public static class Response
{
    public sealed record RoleResponse(int RoleId, string Name, string Description);

    public sealed record RoleDetailResponse(
        int RoleId,
        string Name,
        string Description,
        DateTime? CreatedAtUtc,
        int? CreatedByUserId,
        DateTime? UpdatedAtUtc,
        int? UpdatedByUserId,
        string? CreatedAtDisplay,
        string? UpdatedAtDisplay)
    {
        public string? CreatedByUserName { get; init; }
        public string? UpdatedByUserName { get; init; }
    }

    public sealed record GetRoleByIdResponse(RoleDetailResponse Role);

    public sealed record GetAllRolesResponse(List<RoleResponse> Roles);

    public sealed record GetRolePermissionsResponse(int RoleId, List<Permission.Response.PermissionResponse> Permissions);
}
