using INuStore.UseCase.Abstractions.Payments;
using INuStore.UseCase.Abstractions.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace INuStore.API.Controllers;

// The payment gateway calls this without a user token. The signature proves who sent the request.
[AllowAnonymous]
[ApiVersion("1")]
public class PaymentWebhookController(IPaymentService paymentService) : ApiController
{
    private const int MaxBodySize = 16 * 1024;

    [HttpPost("Receive")]
    [RequestSizeLimit(MaxBodySize)]
    public async Task<IActionResult> Receive(
        [FromHeader(Name = PaymentWebhookFormat.SignatureHeader)] string? signature, CancellationToken cancellationToken = default)
    {
        // The signature covers the exact bytes, so the body is read as sent instead of being bound to a model.
        using var body = new MemoryStream();
        await Request.Body.CopyToAsync(body, cancellationToken);

        return Ok(await paymentService.HandleWebhook(body.ToArray(), signature, cancellationToken));
    }
}
