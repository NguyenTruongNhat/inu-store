using INuStore.API.DependencyInjection.Extensions;
using INuStore.API.Middlewares;
using INuStore.Infrastructure.DependencyInjection.Extensions;
using INuStore.UseCase.DependencyInjection.Extensions;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

// Add Serilog configuration
Log.Logger = new LoggerConfiguration().ReadFrom
    .Configuration(builder.Configuration)
    .CreateLogger();

builder.Logging
    .ClearProviders()
    .AddSerilog();

builder.Host.UseSerilog();

// Infrastructure Dependency Injection
builder.Services.AddInfrastructure(builder.Configuration);

// UseCase Dependency Injection
builder.Services.AddUseCase();

// API Dependency Injection
builder.Services.AddApi(builder.Configuration);

if (builder.Environment.IsDevelopment())
{
    builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
        .WithOrigins("http://localhost:5173")
        .AllowAnyHeader()
        .AllowAnyMethod()));
}

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    await app.Services.ApplyMigrationsAsync(app.Lifetime.ApplicationStopping);
}

app.ConfigureSwagger();
app.UseMiddleware<ExceptionHandlingMiddleware>();
app.UseHttpsRedirection();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseCors();
    app.MapOpenApi();

    var uploadTestPage = Path.GetFullPath("../../frontend/presign.url.demo/index.html", app.Environment.ContentRootPath);
    app.MapGet("/upload-test", () => File.Exists(uploadTestPage) 
    ? Results.File(uploadTestPage, "text/html; charset=utf-8") 
    : Results.NotFound())
        .ExcludeFromDescription();

    var multipartUploadTestPage = Path.GetFullPath("../../frontend/multipart.upload.demo/index.html",
                                                   app.Environment.ContentRootPath);
    app.MapGet("/multipart-upload-test", () => File.Exists(multipartUploadTestPage)
        ? Results.File(multipartUploadTestPage, "text/html; charset=utf-8")
        : Results.NotFound())
        .ExcludeFromDescription();
}

app.UseAuthorization();

// Custom Middleware for Global transaction
app.UseMiddleware<TransactionMiddleware>();

app.MapControllers();
app.MapAppHealthChecks();

app.Run();
