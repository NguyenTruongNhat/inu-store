---
paths:
  - "src/**/*.cs"
  - "tests/**/*.cs"
---

# C# style

- Keep signatures, argument lists and expressions on one line when they fit in 120 characters; otherwise
  wrap at a natural break. Follow `.editorconfig`.
- Propagate `CancellationToken` through services and repositories.
- Await DbContext operations sequentially (the threading comment in `UserService.ReplaceUserRoles` suggests
  otherwise for no-tracking queries).
- Omit XML `summary`/`inheritdoc` comments.
