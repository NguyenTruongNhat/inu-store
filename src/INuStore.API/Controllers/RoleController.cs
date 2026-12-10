using INuStore.API.Filters;
using INuStore.Contract.Service.V1.Role;
using INuStore.Domain.Enums;
using INuStore.UseCase.Abstractions.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace INuStore.API.Controllers;

[Authorize(Roles = nameof(RoleType.Admin))]
[ApiVersion("1")]
public class RoleController(IRoleService roleService) : ApiController
{
    [HttpGet("{roleId:int}/permissions")]
    [Validate<Request.RoleIdRoute>]
    public async Task<IActionResult> GetRolePermissions(
        [FromRoute] Request.RoleIdRoute route, CancellationToken cancellationToken = default)
        => Ok(await roleService.GetRolePermissions(route.RoleId, cancellationToken));

    [HttpGet("GetAllRoles")]
    public async Task<IActionResult> GetAllRoles(CancellationToken cancellationToken = default)
        => Ok(await roleService.GetAllRoles(cancellationToken));

    [HttpGet("GetRoleById")]
    [Validate<Query.GetRoleById>]
    public async Task<IActionResult> GetRoleById([FromQuery] Query.GetRoleById request, CancellationToken cancellationToken = default)
        => Ok(await roleService.GetRoleById(request, cancellationToken));

    [HttpPost("CreateRole")]
    [Validate<Command.CreateRole>]
    public async Task<IActionResult> CreateRole([FromBody] Command.CreateRole request, CancellationToken cancellationToken = default)
        => Ok(await roleService.CreateRole(request, cancellationToken));

    [HttpPut("UpdateRole")]
    [Validate<Command.UpdateRole>]
    public async Task<IActionResult> UpdateRole([FromBody] Command.UpdateRole request, CancellationToken cancellationToken = default)
        => Ok(await roleService.UpdateRole(request, cancellationToken));

    [HttpPatch("{roleId:int}/permissions")]
    [Validate<Request.RoleIdRoute>]
    [Validate<Command.AssignPermissions>]
    public async Task<IActionResult> AssignPermissions([FromRoute] Request.RoleIdRoute route, [FromBody] Command.AssignPermissions request,
        CancellationToken cancellationToken)
        => Ok(await roleService.AssignPermissions(route.RoleId, request, cancellationToken));

    [HttpDelete("{roleId:int}/permissions/{permissionId:int}")]
    [Validate<Request.RolePermissionRoute>]
    public async Task<IActionResult> RevokePermission([FromRoute] Request.RolePermissionRoute route,
        CancellationToken cancellationToken)
        => Ok(await roleService.RevokePermission(route.RoleId, route.PermissionId, cancellationToken));

    [HttpDelete("DeleteRole")]
    [Validate<Command.DeleteRole>]
    public async Task<IActionResult> DeleteRole([FromBody] Command.DeleteRole request, CancellationToken cancellationToken = default)
        => Ok(await roleService.DeleteRole(request, cancellationToken));
}
