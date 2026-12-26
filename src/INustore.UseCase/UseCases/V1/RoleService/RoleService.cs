using AutoMapper;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Role;
using INuStore.Domain.Entities.Identity;
using INuStore.Domain.Enums;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.UnitOfWork;
using PermissionResponse = INuStore.Contract.Service.V1.Permission.Response.PermissionResponse;

namespace INuStore.UseCase.UseCases.V1.RoleService;

public sealed class RoleService(IUnitOfWork unitOfWork, IMapper mapper) : IRoleService
{
    public async Task<Result<Response.GetRolePermissionsResponse>> GetRolePermissions(
        int roleId, CancellationToken cancellationToken = default)
    {
        _ = await FindRoleAsync(roleId, cancellationToken);
        var permissions = await unitOfWork.PermissionRepository.GetByRoleIdAsync(roleId, cancellationToken);
        var response = mapper.Map<List<PermissionResponse>>(permissions);
        return Result.Success(new Response.GetRolePermissionsResponse(roleId, response));
    }

    public async Task<Result<Response.GetAllRolesResponse>> GetAllRoles(CancellationToken cancellationToken = default)
    {
        var roles = await unitOfWork.RoleRepository.GetAllAsync(cancellationToken);
        return Result.Success(new Response.GetAllRolesResponse(mapper.Map<List<Response.RoleResponse>>(roles)));
    }

    public async Task<Result<Response.GetRoleByIdResponse>> GetRoleById(Query.GetRoleById request, CancellationToken cancellationToken = default)
    {
        var role = await FindRoleAsync(request.RoleId, cancellationToken);
        var userIds = new[] { role.CreatedByUserId, role.UpdatedByUserId }.OfType<int>().ToArray();
        var userNames = await unitOfWork.UserRepository.GetUserNamesByIdsAsync(userIds, cancellationToken);
        var response = mapper.Map<Response.RoleDetailResponse>(role) with
        {
            CreatedByUserName = role.CreatedByUserId is int creatorId ? userNames.GetValueOrDefault(creatorId) : null,
            UpdatedByUserName = role.UpdatedByUserId is int updaterId ? userNames.GetValueOrDefault(updaterId) : null,
        };

        return Result.Success(new Response.GetRoleByIdResponse(response));
    }

    public async Task<Result> CreateRole(Command.CreateRole request, CancellationToken cancellationToken = default)
    {
        var name = request.Name.Trim();
        await EnsureUniqueNameAsync(name, null, cancellationToken);
        // Reserve built-in names even if seeding has not yet created them.
        if (IsBuiltIn(name))
        {
            throw new RoleException.BuiltInRoleException();
        }

        unitOfWork.RoleRepository.Add(mapper.Map<Role>(request));
        return Result.Success();
    }

    public async Task<Result> UpdateRole(Command.UpdateRole request, CancellationToken cancellationToken = default)
    {
        var role = await FindRoleAsync(request.RoleId, cancellationToken);
        var name = request.Name.Trim();
        if (IsBuiltIn(role.Name) && !string.Equals(role.Name, name, StringComparison.Ordinal)
            || !IsBuiltIn(role.Name) && IsBuiltIn(name))
        {
            throw new RoleException.BuiltInRoleException();
        }

        await EnsureUniqueNameAsync(name, role.Id, cancellationToken);
        role.Name = name;
        role.Description = request.Description ?? string.Empty;
        unitOfWork.RoleRepository.Update(role);
        return Result.Success();
    }

    public async Task<Result> DeleteRole(Command.DeleteRole request, CancellationToken cancellationToken = default)
    {
        var role = await FindRoleAsync(request.RoleId, cancellationToken);
        if (IsBuiltIn(role.Name))
        {
            throw new RoleException.BuiltInRoleException();
        }

        if (await unitOfWork.RoleRepository.HasAssignmentsAsync(role.Id, cancellationToken))
        {
            throw new RoleException.RoleAssignedException();
        }

        unitOfWork.RoleRepository.Remove(role);
        return Result.Success();
    }

    public async Task<Result> AssignPermissions(int roleId, Command.AssignPermissions request, CancellationToken cancellationToken = default)
    {
        var role = await GetRoleForPermissionUpdateAsync(roleId, cancellationToken);
        var requestedIds = request.PermissionIds.Distinct().ToArray();
        var existingIds = await unitOfWork.PermissionRepository.GetExistingIdsAsync(requestedIds, cancellationToken);

        foreach (var missingId in requestedIds.Except(existingIds))
        {
            throw new PermissionException.PermissionNotFoundException(missingId);
        }

        var assignedIds = role.RolePermissions.Select(assignment => assignment.PermissionId);
        foreach (var permissionId in requestedIds.Except(assignedIds))
        {
            unitOfWork.RoleRepository.AddPermissionAssignment(new RolePermission
            {
                RoleId = role.Id,
                PermissionId = permissionId
            });
        }

        return Result.Success();
    }

    public async Task<Result> RevokePermission(int roleId, int permissionId, CancellationToken cancellationToken = default)
    {
        var role = await GetRoleForPermissionUpdateAsync(roleId, cancellationToken);
        _ = await unitOfWork.PermissionRepository.FindByIdAsync(permissionId, cancellationToken)
            ?? throw new PermissionException.PermissionNotFoundException(permissionId);

        var assignment = role.RolePermissions.SingleOrDefault(assignment => assignment.PermissionId == permissionId);
        if (assignment is not null)
        {
            unitOfWork.RoleRepository.RemovePermissionAssignment(assignment);
        }

        return Result.Success();
    }

    private async Task<Role> GetRoleForPermissionUpdateAsync(int roleId, CancellationToken cancellationToken)
        => await unitOfWork.RoleRepository.GetRoleForPermissionUpdateAsync(roleId, cancellationToken)
            ?? throw new RoleException.RoleNotFoundException(roleId);

    private async Task<Role> FindRoleAsync(int roleId, CancellationToken cancellationToken)
        => await unitOfWork.RoleRepository.FindByIdAsync(roleId, cancellationToken)
            ?? throw new RoleException.RoleNotFoundException(roleId);

    private async Task EnsureUniqueNameAsync(string name, int? excludedRoleId, CancellationToken cancellationToken)
    {
        if (await unitOfWork.RoleRepository.NameExistsAsync(name, excludedRoleId, cancellationToken))
        {
            throw new RoleException.DuplicateRoleNameException();
        }
    }

    private static bool IsBuiltIn(string name)
        => RoleType.List.Any(role => string.Equals(role.Name, name, StringComparison.OrdinalIgnoreCase));
}
