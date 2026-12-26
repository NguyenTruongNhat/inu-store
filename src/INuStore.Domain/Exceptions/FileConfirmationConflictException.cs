namespace INuStore.Domain.Exceptions;

public sealed class FileConfirmationConflictException(Exception innerException)
    : BadRequestException("File confirmation conflicted. Retry with the same file ID.", innerException);
