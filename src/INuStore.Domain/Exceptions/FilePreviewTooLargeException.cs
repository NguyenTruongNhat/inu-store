namespace INuStore.Domain.Exceptions;

public sealed class FilePreviewTooLargeException()
    : DomainException("Content Too Large", "This file exceeds the preview size limit.");
