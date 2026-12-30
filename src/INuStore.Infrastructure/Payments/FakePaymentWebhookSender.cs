using System.Net.Http.Headers;
using System.Net.Mime;
using System.Text.Json;
using System.Threading.Channels;
using INuStore.Contract.Service.V1.Payment;
using INuStore.Infrastructure.DependencyInjection.Options;
using INuStore.UseCase.Abstractions.Payments;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace INuStore.Infrastructure.Payments;

public sealed class FakePaymentWebhookSender(Channel<FakePayment> payments, IHttpClientFactory httpClientFactory,
    IPaymentWebhookSigner webhookSigner, IOptions<PaymentOptions> options, ILogger<FakePaymentWebhookSender> logger)
    : BackgroundService
{
    private const int MaxAttempts = 5;
    private const int MaxParallelDeliveries = 20;
    private static readonly TimeSpan ProcessingTime = TimeSpan.FromSeconds(2);

    protected override Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var parallelOptions = new ParallelOptions
        {
            MaxDegreeOfParallelism = MaxParallelDeliveries,
            CancellationToken = stoppingToken
        };

        return Parallel.ForEachAsync(payments.Reader.ReadAllAsync(stoppingToken), parallelOptions, DeliverAsync);
    }

    private async ValueTask DeliverAsync(FakePayment payment, CancellationToken cancellationToken)
    {
        var delay = ProcessingTime;
        for (var attempt = 1; attempt <= MaxAttempts; attempt++)
        {
            await Task.Delay(delay, cancellationToken);
            if (await TrySendAsync(payment, attempt, cancellationToken))
            {
                return;
            }

            delay *= 2;
        }

        logger.LogError("Gave up sending the webhook of payment {ProviderPaymentId} after {MaxAttempts} attempts",
            payment.ProviderPaymentId, MaxAttempts);
    }

    private async Task<bool> TrySendAsync(FakePayment payment, int attempt, CancellationToken cancellationToken)
    {
        try
        {
            using var request = CreateRequest(payment);
            using var response = await httpClientFactory.CreateClient().SendAsync(request, cancellationToken);
            if (response.IsSuccessStatusCode)
            {
                return true;
            }

            logger.LogWarning("Webhook attempt {Attempt} of payment {ProviderPaymentId} returned status {StatusCode}",
                attempt, payment.ProviderPaymentId, (int)response.StatusCode);
        }
        catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
        {
            // An unhandled exception in a background service would stop the whole API.
            logger.LogWarning(exception, "Webhook attempt {Attempt} of payment {ProviderPaymentId} failed",
                attempt, payment.ProviderPaymentId);
        }

        return false;
    }

    private HttpRequestMessage CreateRequest(FakePayment payment)
    {
        var status = payment.IsSuccessful ? PaymentWebhookFormat.Succeeded : PaymentWebhookFormat.Failed;
        var body = JsonSerializer.SerializeToUtf8Bytes(
            new Command.PaymentWebhook(payment.ProviderPaymentId, status), JsonSerializerOptions.Web);

        var content = new ByteArrayContent(body);
        content.Headers.ContentType = new MediaTypeHeaderValue(MediaTypeNames.Application.Json);

        var request = new HttpRequestMessage(HttpMethod.Post, options.Value.WebhookUrl) { Content = content };
        request.Headers.Add(PaymentWebhookFormat.SignatureHeader, webhookSigner.Sign(body));
        return request;
    }
}
