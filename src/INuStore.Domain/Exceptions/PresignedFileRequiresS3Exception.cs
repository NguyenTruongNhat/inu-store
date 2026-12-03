namespace INuStore.Domain.Exceptions;

public sealed class PresignedFileRequiresS3Exception() : ConflictException("Presigned URLs are available for S3 files only.");
