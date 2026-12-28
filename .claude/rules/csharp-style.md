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
- Write code for humans first: it should read top to bottom without decoding. Prefer clear code over short code.
- Give each method one job and a name that says what it does (`GetStatusCode`, `LogException`).
- Avoid clever constructs: nullable tricks with pattern matching, casts that rely on an earlier check, nested
  ternaries, or one method returning several unrelated values as a tuple.
- Write comments in English, and only to explain why.
- Define new domain enumerations with `Ardalis.SmartEnum` (see `Domain/Enums/RoleType.cs`), not `enum`; map them in EF
  with `HasConversion` to their `int` value. Existing `enum` types stay unless asked to convert them.
