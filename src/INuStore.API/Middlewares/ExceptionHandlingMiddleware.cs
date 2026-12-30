using INuStore.Domain.Exceptions;
using INuStore.UseCase.Exceptions;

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
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            // The client canceled the request, so this is not a server error.
            HandleCanceledRequest(context);
        }
        catch (Exception exception)
        {
            var statusCode = GetStatusCode(exception);

            LogException(context, exception, statusCode);

            // A response that has already started cannot be overwritten.
            if (context.Response.HasStarted)
            {
                throw;
            }

            await WriteErrorResponseAsync(context, exception, statusCode);
        }
    }

    private static int GetStatusCode(Exception exception)
    {
        return exception switch
        {
            BadRequestException => StatusCodes.Status400BadRequest,
            InvalidCredentialsException => StatusCodes.Status401Unauthorized,
            InvalidTokenException => StatusCodes.Status401Unauthorized,
            InvalidWebhookSignatureException => StatusCodes.Status401Unauthorized,
            NotFoundException => StatusCodes.Status404NotFound,
            ConflictException => StatusCodes.Status409Conflict,
            _ => StatusCodes.Status500InternalServerError
        };
    }

    private static async Task WriteErrorResponseAsync(HttpContext context, Exception exception, int statusCode)
    {
        // Hide error details by default to avoid leaking internal information.
        var title = "Server Error";
        var detail = "Something went wrong. Please try again later.";

        // Business errors (4xx) return the exception content to the client.
        if (exception is DomainException domainException && statusCode < StatusCodes.Status500InternalServerError)
        {
            title = domainException.Title;
            detail = domainException.Message;
        }

        var response = new
        {
            title,
            status = statusCode,
            detail,
            errors = (object?)null
        };

        context.Response.StatusCode = statusCode;
        await context.Response.WriteAsJsonAsync(response);
    }

    private void LogException(HttpContext context, Exception exception, int statusCode)
    {
        // 5xx means the server failed; 4xx means the request was at fault.
        var logLevel = statusCode >= StatusCodes.Status500InternalServerError ? LogLevel.Error : LogLevel.Warning;

        _logger.Log(logLevel, exception, "Request {RequestMethod} {RequestPath} failed with status {StatusCode}",
            context.Request.Method, context.Request.Path, statusCode);
    }

    private void HandleCanceledRequest(HttpContext context)
    {
        _logger.LogDebug("Request {RequestMethod} {RequestPath} was canceled by the client",
            context.Request.Method, context.Request.Path);

        if (!context.Response.HasStarted)
        {
            context.Response.StatusCode = StatusCodes.Status499ClientClosedRequest;
        }
    }
}
