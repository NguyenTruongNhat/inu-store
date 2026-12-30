using INuStore.Domain.Exceptions;

namespace INuStore.UseCase.Exceptions;

public sealed class InvalidWebhookSignatureException()
    : DomainException("Authentication Failure", "The webhook signature is invalid.");
