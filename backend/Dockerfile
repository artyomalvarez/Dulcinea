FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY Directory.Build.props ./
COPY Dulcinea.sln ./
COPY src/Dulcinea.Domain/Dulcinea.Domain.csproj src/Dulcinea.Domain/
COPY src/Dulcinea.Application/Dulcinea.Application.csproj src/Dulcinea.Application/
COPY src/Dulcinea.Infrastructure/Dulcinea.Infrastructure.csproj src/Dulcinea.Infrastructure/
COPY src/Dulcinea.Api/Dulcinea.Api.csproj src/Dulcinea.Api/

RUN dotnet restore src/Dulcinea.Api/Dulcinea.Api.csproj

COPY src/ src/
RUN dotnet publish src/Dulcinea.Api/Dulcinea.Api.csproj \
    -c Release \
    -o /app/publish \
    --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

USER $APP_UID
COPY --from=build /app/publish .

ENTRYPOINT ["dotnet", "Dulcinea.Api.dll"]
