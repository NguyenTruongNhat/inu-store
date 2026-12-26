namespace INuStore.Domain.Exceptions;

public abstract class BadRequestException : DomainException
{
    protected BadRequestException(string message, Exception? innerException = null)
        : base("Bad Request", message, innerException)
    {
    }
}
