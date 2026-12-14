using INuStore.Domain.Entities.Files;

namespace INuStore.UseCase.Abstractions.Repositories;

public interface IStoredFileRepository
{
    IQueryable<StoredFile> FindAll();
    void Add(StoredFile file);
    Task<StoredFile?> GetByIdAsync(Guid id, CancellationToken cancellationToken);
}
