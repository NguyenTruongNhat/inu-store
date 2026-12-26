namespace INuStore.Domain.Exceptions;

public sealed class FilePreviewNotSupportedException()
    : BadRequestException("This file type cannot be previewed.");
