namespace INuStore.Domain.Exceptions;

public sealed class FilePreviewNotSupportedException()
    : DomainException("Unsupported Media Type", "This file type cannot be previewed.");
