using INuStore.Domain.Entities.Files;
using INuStore.UseCase.Abstractions.Repositories;
using Microsoft.EntityFrameworkCore;

namespace INuStore.Infrastructure.Repositories;

public sealed class StoredFileRepository(ApplicationDbContext context)
    : IStoredFileRepository
{
    public IQueryable<StoredFile> FindAll() => context.Set<StoredFile>().AsNoTracking();

    public void Add(StoredFile file) => context.Set<StoredFile>().Add(file);
    public Task<StoredFile?> GetByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        return context.Set<StoredFile>()
            .AsNoTracking()
            .SingleOrDefaultAsync(file => file.Id == id, cancellationToken);
    }
}
