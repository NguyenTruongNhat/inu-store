using INuStore.API.Files;
using INuStore.API.Filters;
using INuStore.API.Models;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.User;
using INuStore.Domain.Enums;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.UseCases.V1.UserService;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace INuStore.API.Controllers;


[Authorize(Roles = nameof(RoleType.Admin))]
[ApiVersion("1")]
public class UserController : ApiController
{
    private readonly IUserService _userService;
    public UserController(IUserService userService)
    {
        _userService = userService;
    }


    //[Authorize(Policy = "allow-gmail")]
    [HttpGet("GetUserById")]
    [Validate<Query.GetUserById>]
    public async Task<IActionResult> GetUserById([FromQuery] Query.GetUserById request, CancellationToken cancellationToken = default)
    {
        var response = await _userService.GetUserById(request, cancellationToken);
        return Ok(response);
    }

    [HttpGet("GetAllUsers")]
    [Validate<Query.GetAllUsers>]
    public async Task<IActionResult> GetAllUsers([FromQuery] Query.GetAllUsers request, CancellationToken cancellationToken = default)
    {
        var result = await _userService.GetAllUsers(request, cancellationToken);
        return Ok(result);
    }

    //[HasPermission(Permissions.User.GetAllUsers)]
    [HttpGet("GetUsersLazy")]
    [Validate<Query.GetUsersLazy>]
    public async Task<IActionResult> GetUsersLazy([FromQuery] Query.GetUsersLazy request, CancellationToken cancellationToken = default)
    {
        var result = await _userService.GetUsersLazy(request, cancellationToken);
        return Ok(result);
    }

    //[HasPermission(Permissions.User.CreateUser)]
    [HttpPost("CreateUser")]
    [Validate<Command.CreateUser>]
    public async Task<IActionResult> CreateUser([FromBody] Command.CreateUser request, CancellationToken cancellationToken = default)
    {
        var result = await _userService.CreateUser(request, cancellationToken);
        return Ok(result);
    }

    [HttpPost("ImportUsers")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(UserImportForm.MaxFileSize + 64 * 1024)]
    [Validate<UserImportForm>]
    public async Task<IActionResult> ImportUsers(
        [FromForm] UserImportForm request, [FromServices] UserImportService service, CancellationToken cancellationToken)
    {
        await using var stream = request.File!.OpenReadStream();
        List<Command.ImportUserRow> rows;
        List<Response.ImportUserError> workbookErrors;

        try
        {
            (rows, workbookErrors) = UserWorkbookReader.Read(stream, cancellationToken);
        }
        catch (InvalidDataException)
        {
            return BadRequest(new { detail = "Use a valid Users workbook with Username, Email and Password columns." });
        }

        var errors = await service.ImportUsers(rows, workbookErrors, cancellationToken);
        if (errors.Count > 0)
        {
            return UnprocessableEntity(new { detail = "The workbook contains errors.", errors });
        }

        return Ok(Result.Success(new Response.ImportUsersResponse(rows.Count)));
    }

    [HttpPut("UpdateUser")]
    [Validate<Command.UpdateUser>]
    public async Task<IActionResult> UpdateUser([FromBody] Command.UpdateUser request, CancellationToken cancellationToken = default)
    {
        var result = await _userService.UpdateUser(request, cancellationToken);
        return Ok(result);
    }

    [HttpDelete("DeleteUser")]
    public async Task<IActionResult> DeleteUser([FromBody] Command.DeleteUser request, CancellationToken cancellationToken = default)
    {
        var result = await _userService.DeleteUser(request, cancellationToken);
        return Ok(result);
    }


    [HttpGet("{userId:int}/roles")]
    [Validate<Request.UserIdRoute>]
    public async Task<IActionResult> GetUserRoles([FromRoute] Request.UserIdRoute route, CancellationToken cancellationToken = default)
    {
        var result = await _userService.GetUserRoles(route.UserId, cancellationToken);

        return Ok(result);
    }

    [HttpGet("{userId:int}/permissions")]
    [Validate<Request.UserIdRoute>]
    public async Task<IActionResult> GetUserPermissions([FromRoute] Request.UserIdRoute route, CancellationToken cancellationToken)
        => Ok(await _userService.GetUserPermissions(route.UserId, cancellationToken));

    [HttpPut("{userId:int}/roles")]
    [Validate<Request.UserIdRoute>]
    [Validate<Command.ReplaceUserRoles>]
    public async Task<IActionResult> ReplaceUserRoles(
        [FromRoute] Request.UserIdRoute route,
        [FromBody] Command.ReplaceUserRoles request,
        CancellationToken cancellationToken = default)
    {
        var result = await _userService.ReplaceUserRoles(route.UserId, request, cancellationToken);
        return Ok(result);
    }

    [HttpPut("{userId:int}/roles/{roleId:int}")]
    [Validate<Command.AssignRoleToUser>]
    public async Task<IActionResult> AssignRoleToUser([FromRoute] Command.AssignRoleToUser request, CancellationToken cancellationToken = default)
    {
        var result = await _userService.AssignRoleToUser(request, cancellationToken);
        return Ok(result);
    }

    [HttpDelete("{userId:int}/roles/{roleId:int}")]
    [Validate<Command.RemoveRoleFromUser>]
    public async Task<IActionResult> RemoveRoleFromUser([FromRoute] Command.RemoveRoleFromUser request, CancellationToken cancellationToken = default)
    {
        var result = await _userService.RemoveRoleFromUser(request, cancellationToken);
        return Ok(result);
    }
}
