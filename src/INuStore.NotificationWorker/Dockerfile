# See https://aka.ms/customizecontainer to learn how to customize your debug container and how Visual Studio uses this Dockerfile to build your images for faster debugging.

# This stage is used when running from VS in fast mode (Default for Debug configuration)
FROM mcr.microsoft.com/dotnet/runtime:10.0 AS base
USER $APP_UID
WORKDIR /app


# This stage is used to build the service project
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src
COPY ["Directory.Build.props","."]
COPY ["src/INuStore.NotificationWorker/INuStore.NotificationWorker.csproj","src/INuStore.NotificationWorker/"]
COPY ["src/INuStore.Infrastructure/INuStore.Infrastructure.csproj","src/INuStore.Infrastructure/"]
COPY ["src/INuStore.Contract/INuStore.Contract.csproj","src/INuStore.Contract/"]
COPY ["src/INuStore.Domain/INuStore.Domain.csproj","src/INuStore.Domain/"]
COPY ["src/INustore.UseCase/INustore.UseCase.csproj","src/INustore.UseCase/"]
RUN dotnet restore "./src/INuStore.NotificationWorker/INuStore.NotificationWorker.csproj"
COPY . .
WORKDIR "/src/src/INuStore.NotificationWorker"
RUN dotnet build "./INuStore.NotificationWorker.csproj" -c $BUILD_CONFIGURATION -o /app/build

# This stage is used to publish the service project to be copied to the final stage
FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "./INuStore.NotificationWorker.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false

# This stage is used in production or when running from VS in regular mode (Default when not using the Debug configuration)
FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "INuStore.NotificationWorker.dll"]