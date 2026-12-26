using INuStore.Domain.Entities.Auditing;

namespace INuStore.Domain.Entities.Identity;

public class Role : DomainEntity<int>, IAuditable
{
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int? CreatedByUserId { get; set; }
    public DateTime? CreatedAtUtc { get; set; }
    public int? UpdatedByUserId { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }
    public List<UserRole> UserRoles { get; set; } = new List<UserRole>();
    public List<RolePermission> RolePermissions { get; set; } = new List<RolePermission>();

}
