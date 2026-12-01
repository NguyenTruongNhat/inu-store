namespace INuStore.Domain.Exceptions;

public sealed class StoredFileNotFoundException() : NotFoundException("The requested file was not found.");
