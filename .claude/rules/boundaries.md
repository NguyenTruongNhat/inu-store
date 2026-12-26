# Boundaries

- Ask before adding or upgrading packages (NuGet or npm), or changing public API contracts, schema or
  architecture rules.
- Create, edit or delete test files only when explicitly asked.
- Never hand-edit existing migrations, designers or the model snapshot.
- Never commit secrets, disable analyzers or force-push. Keep the narrow advisory suppression in
  `Directory.Build.props`.
- Starting the API in Development applies migrations to the configured database. Confirm the target first,
  and also before `dotnet ef database update`.
- Running the worker sends real email when a provider is configured.
