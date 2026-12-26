---
paths:
  - "tests/**"
---

# Testing

- xUnit and Moq. `tests/INuStore.UnitTets` holds service tests, `tests/INuStore.Tests` architecture tests.
- Run a single test with a name filter:

```powershell
dotnet test tests/INuStore.Tests/INuStore.Tests.csproj --no-build --filter "FullyQualifiedName~Domain_Should_Not_Depend_On_Other_Layers"
```
