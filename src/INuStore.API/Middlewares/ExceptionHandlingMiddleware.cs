using System.Text.Json;
using INuStore.Domain.Entities.Files;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Exceptions;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace INuStore.API.Middlewares;

internal sealed class ExceptionHandlingMiddleware : IMiddleware
{
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(ILogger<ExceptionHandlingMiddleware> logger)
        => _logger = logger;

    public async Task InvokeAsync(HttpContext context, RequestDelegate next)
    {
        try
        {
            await next(context);
        }
        catch (Exception exception)
        {
            _logger.LogError(
                exception,
                "Unhandled exception on {RequestMethod} {RequestPath}",
                context.Request.Method,
                context.Request.Path);

            await HandleExceptionAsync(context, exception);
        }
    }

    private static async Task HandleExceptionAsync(HttpContext httpContext, Exception exception)
    {
        var statusCode = GetStatusCode(exception);

        var response = new
        {
            title = GetTitle(exception),
            status = statusCode,
            detail = GetDetail(exception, statusCode),
            errors = GetErrors(exception),
        };

        httpContext.Response.ContentType = "application/json";

        httpContext.Response.StatusCode = statusCode;

        await httpContext.Response.WriteAsync(JsonSerializer.Serialize(response));
    }

    private static bool IsDuplicateStoredFile(Exception exception)
        => exception is DbUpdateException { InnerException: SqlException { Number: 2627 } } updateException
            && updateException.Entries.Count == 1
            && updateException.Entries[0].Entity is StoredFile;

    private static int GetStatusCode(Exception exception) =>
        exception switch
        {
            DbUpdateConcurrencyException => StatusCodes.Status409Conflict,
            _ when IsDuplicateStoredFile(exception) => StatusCodes.Status409Conflict,
            DbUpdateException => StatusCodes.Status500InternalServerError,
            InvalidCredentialsException => StatusCodes.Status401Unauthorized,
            InvalidTokenException => StatusCodes.Status401Unauthorized,
            FilePreviewNotSupportedException => StatusCodes.Status415UnsupportedMediaType,
            FilePreviewTooLargeException => StatusCodes.Status413PayloadTooLarge,
            ConflictException => StatusCodes.Status409Conflict,
            BadRequestException => StatusCodes.Status400BadRequest,
            NotFoundException => StatusCodes.Status404NotFound,
            //Application.Exceptions.ValidationException => StatusCodes.Status422UnprocessableEntity,
            //FluentValidation.ValidationException => StatusCodes.Status400BadRequest,
            FormatException => StatusCodes.Status422UnprocessableEntity,
            _ => StatusCodes.Status500InternalServerError
        };

    private static string GetTitle(Exception exception) =>
        exception switch
        {
            DbUpdateConcurrencyException => "Conflict",
            _ when IsDuplicateStoredFile(exception) => "Conflict",
            DomainException applicationException => applicationException.Title,
            _ => "Server Error"
        };

    private static string GetDetail(Exception exception, int statusCode) =>
        exception switch
        {
            DbUpdateConcurrencyException => "This record has changed or no longer exists. Please refresh and try again.",
            _ when IsDuplicateStoredFile(exception) => "File confirmation conflicted. Retry with the same file ID.",
            DbUpdateException => "Record have been changed by another user. Please refresh and try again.",
            _ when statusCode == StatusCodes.Status500InternalServerError => "Something went wrong. Please try again later.",
            _ => exception.Message
        };

    private static IReadOnlyCollection<ValidationError> GetErrors(Exception exception)
    {
        IReadOnlyCollection<ValidationError>? errors = null;

        if (exception is ValidationException validationException)
        {
            errors = validationException.Errors;
        }

        return errors;
    }

}
