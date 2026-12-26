---
paths:
  - "src/INuStore.Infrastructure/**"
  - "src/INustore.UseCase/**/*.cs"
  - "src/INuStore.API/Middlewares/**"
---

# Persistence and transactions

- `TransactionMiddleware` wraps every POST/PUT/PATCH/DELETE request: it rolls back on status >= 400, otherwise
  saves and commits. A failed `Result` returned with HTTP 200 still commits.
- Repositories only stage writes. A new repository is exposed on `IUnitOfWork`, injected into `EFUnitOfWork`
  and registered in Infrastructure.
- `RepositoryBase.FindAll` is untracked; `FindByIdAsync` and `FindSingleAsync` track. There is no lazy loading.
- `AuditSaveChangesInterceptor` fills audit fields; only the API supplies the current user.
- Cache removal by prefix only sees keys set by the current process.
- Deployment SQL lives in `deployment/sql/`.
