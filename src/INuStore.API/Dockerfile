# See https://aka.ms/customizecontainer to learn how to customize your debug container and how Visual Studio uses this Dockerfile to build your images for faster debugging.

# This stage is used when running from VS in fast mode (Default for Debug configuration)
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS base
USER $APP_UID
WORKDIR /app
EXPOSE 8080
EXPOSE 8081


# This stage is used to build the service project
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src
COPY ["Directory.Build.props","."]
COPY ["src/INuStore.API/INuStore.API.csproj","src/INuStore.API/"]
COPY ["src/INuStore.Infrastructure/INuStore.Infrastructure.csproj","src/INuStore.Infrastructure/"]
COPY ["src/INuStore.Contract/INuStore.Contract.csproj","src/INuStore.Contract/"]
COPY ["src/INuStore.Domain/INuStore.Domain.csproj","src/INuStore.Domain/"]
COPY ["src/INustore.UseCase/INustore.UseCase.csproj","src/INustore.UseCase/"]
RUN dotnet restore "./src/INuStore.API/INuStore.API.csproj"
COPY . .
WORKDIR "/src/src/INuStore.API"
RUN dotnet build "./INuStore.API.csproj" -c $BUILD_CONFIGURATION -o /app/build

# This stage is used to publish the service project to be copied to the final stage
FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "./INuStore.API.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false

FROM build AS bundle
RUN dotnet tool install dotnet-ef --tool-path /tools --version 10.0.14
RUN DOTNET_ENVIRONMENT=Production ASPNETCORE_ENVIRONMENT=Production /tools/dotnet-ef migrations bundle \
    --project ../INuStore.Infrastructure/INuStore.Infrastructure.csproj \
    --startup-project INuStore.API.csproj --context ApplicationDbContext \
    --configuration Release --output /app/migrate

FROM base AS migrate
COPY --from=bundle /app/migrate ./
COPY --from=publish /app/publish/appsettings.json ./
ENTRYPOINT ["./migrate"]

# This stage is used in production or when running from VS in regular mode (Default when not using the Debug configuration)
FROM base AS final
WORKDIR /app
USER root
RUN mkdir -p /app/uploads && chown "$APP_UID" /app/uploads
USER $APP_UID
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "INuStore.API.dll"]
