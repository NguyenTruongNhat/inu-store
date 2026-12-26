---
paths:
  - "src/INuStore.API/**"
  - "src/INuStore.Contract/**"
  - "src/INuStore.Domain/**"
  - "src/INustore.UseCase/**"
---

# API design and backend features

## Adding a feature

Follow the Permission feature: Domain entity and exception, Contract DTOs, UseCase service, validator and
profile, Infrastructure repository and configuration, then the API controller. Update
`src/INuStore.API/INuStore.API.http` for endpoint changes.

## Requests, responses and errors

- Validate with FluentValidation in UseCase and `[Validate<TModel>]` on every bound model, not with
  DataAnnotations or controller checks.
- Return Contract DTOs, never entities or password hashes. Keep the existing `Result` envelopes.
- Business failures throw domain exceptions, mapped to status codes in `ExceptionHandlingMiddleware`. Do not
  change error contracts silently.
- Use `[ProducesResponseType]` only for HTTP 200.

## Known user quirks

Confirm intent before changing these.

- `GetUserById` validation requires an ID above 7.
- Updating or deleting a missing user returns success.
- `ReplaceUserRoles` skips unknown role IDs, so it can partially replace or clear assignments.
