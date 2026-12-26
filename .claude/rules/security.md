---
paths:
  - "src/**/*.cs"
  - "src/**/appsettings*.json"
---

# Configuration and security

- Settings: `ConnectionStrings__ConnectionStrings` (SQL), `ConnectionStrings__Redis`, and
  `JwtOption__SecretKey`, `__Issuer`, `__Audience`, `__ExpireMin`.
- Read each action's authorization attributes; unannotated actions are open. Several presigned upload and read
  actions in `FilesController` have `[Authorize]` commented out.
- JWT validation does not check issuer or audience. EF sensitive-data logging is enabled.
- Permission names in claims must match `Domain/Constants/Permissions.cs`.
- Refresh sessions live in Redis, keyed by username, for 7 days. Revoking one does not invalidate issued
  access tokens, and refresh/login/revoke are not atomic.
