namespace INuStore.Domain.Exceptions;

public sealed class MultipartUploadException(string message) : BadRequestException(message);
