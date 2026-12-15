namespace INuStore.Domain.Entities.Auditing;

public interface IDateTracking
{
    DateTime? CreatedAtUtc { get; set; }
    DateTime? UpdatedAtUtc { get; set; }
}
