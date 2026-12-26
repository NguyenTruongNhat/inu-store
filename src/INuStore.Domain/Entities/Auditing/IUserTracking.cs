namespace INuStore.Domain.Entities.Auditing;

public interface IUserTracking
{
    int? CreatedByUserId { get; set; }
    int? UpdatedByUserId { get; set; }
}
