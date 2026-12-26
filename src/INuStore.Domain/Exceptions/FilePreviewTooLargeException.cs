namespace INuStore.Domain.Exceptions;

public sealed class FilePreviewTooLargeException()
    : BadRequestException("This file exceeds the preview size limit.");
