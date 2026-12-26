# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.
Topic rules live in `.claude/rules/`; most load only when matching files are read or edited.

## Overview

INuStore is an ASP.NET Core API (`net10.0`, EF Core with SQL Server, Redis) with a React console and a
background email worker. It covers identity and permissions, application parameters, file storage
(local and S3), media management and email notifications. Source is the authority: `technical-docs/` and
`AGENTS-VN.md` can be stale.

## Commands

Run from the repository root in PowerShell. There is no CI, Dockerfile or Compose file; do not invent commands for them.

```powershell
dotnet restore INuStore.slnx
dotnet build INuStore.slnx --no-restore
dotnet test INuStore.slnx --no-build
```

```powershell
dotnet format INuStore.slnx --verify-no-changes --no-restore
```

```powershell
dotnet run --project src/INuStore.API --launch-profile https
```

```powershell
dotnet run --project src/INuStore.NotificationWorker
```

```powershell
dotnet ef migrations add DescribeSchemaChange --project src/INuStore.Infrastructure --startup-project src/INuStore.API --context ApplicationDbContext -- --environment Development
```

The API serves `https://localhost:7005` (`https` profile); Swagger is at `/swagger`.

Frontend, from `frontend/INuStore.Web`:

```powershell
npm ci
npm run dev
npm run lint
npm run format:check
npm run build
```

## Architecture

```text
API ------------> Infrastructure ----------> UseCase
 |                 |    |                      |   |
 +--> UseCase      |    +--> Contract <---------+   |
                   +-------> Domain <--------------+
NotificationWorker --> Infrastructure, UseCase
```

- API: HTTP binding, authorization, filters, middleware, composition.
- Contract: versioned DTOs and shared Result/pagination types. Domain: entities, constants, enums, exceptions.
- UseCase: services, validators, AutoMapper profiles, and the persistence/security/cache/storage interfaces.
- Infrastructure: implementations of those interfaces, EF configurations and migrations.
- Domain and Contract reference no solution project; UseCase never references Infrastructure or API;
  Infrastructure never references API. `tests/INuStore.Tests/ArchitectureTests.cs` enforces this.
- Controllers call services directly. `Command`/`Query` are DTO containers; there is no MediatR or Mapster.
- Keep the disk spellings `INustore.UseCase` and `INuStore.UnitTets`; the namespace is `INuStore.UseCase`.
- Each layer registers services in `DependencyInjection/Extensions/ServiceCollectionExtensions.cs`.
