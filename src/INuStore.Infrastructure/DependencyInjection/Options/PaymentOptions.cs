using System.ComponentModel.DataAnnotations;

namespace INuStore.Infrastructure.DependencyInjection.Options;

public sealed class PaymentOptions
{
    public const string SectionName = "Payment";

    [Required(ErrorMessage = "Payment:WebhookSecret is required. Set it with user-secrets or an environment variable.")]
    [MinLength(32, ErrorMessage = "Payment:WebhookSecret must have at least 32 characters.")]
    public string WebhookSecret { get; init; } = string.Empty;

    [Required(ErrorMessage = "Payment:WebhookUrl is required.")]
    [Url(ErrorMessage = "Payment:WebhookUrl must be an absolute URL.")]
    public string WebhookUrl { get; init; } = string.Empty;
}
