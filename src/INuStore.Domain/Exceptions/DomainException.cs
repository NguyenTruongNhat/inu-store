namespace INuStore.Domain.Exceptions;

public abstract class DomainException : Exception
{
    protected DomainException(string title, string message, Exception? innerException = null)
        : base(message, innerException) =>
        Title = title;

    public string Title { get; }
}
