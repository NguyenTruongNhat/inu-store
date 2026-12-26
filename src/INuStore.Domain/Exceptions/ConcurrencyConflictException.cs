namespace INuStore.Domain.Exceptions;

public sealed class ConcurrencyConflictException(Exception innerException)
    : ConflictException("This record has changed or no longer exists. Please refresh and try again.", innerException);
