using INuStore.Contract.Abstractions.Share;

namespace INuStore.Contract.Service.V1.User;

public static class Query
{
    public record GetUserById(int UserId);
    public sealed record GetAllUsers(
        int PageIndex = PagedResult<Response.UserResponse>.DefaultPageIndex,
        int PageSize = PagedResult<Response.UserResponse>.DefaultPageSize);

    public sealed record GetUsersLazy(
        int? AfterId = null,
        int PageSize = PagedResult<Response.UserResponse>.DefaultPageSize);
}
