namespace INuStore.Contract.Service.V1.File;

public sealed record StartMultipartUploadRequest(CreatePresignedUploadRequest File, long Size);

public sealed record MultipartUploadSessionRequest(Guid Id);

public sealed record SignMultipartPartRequest(int PartNumber);

public sealed record UploadedPart(int PartNumber, string ETag);

public sealed record CompleteMultipartUploadRequest(IReadOnlyList<UploadedPart> Parts);

public sealed record StartMultipartUploadResponse(Guid Id, int PartSize, int PartCount, DateTimeOffset ExpiresAtUtc);

public sealed record SignMultipartPartResponse(string Url, DateTimeOffset ExpiresAtUtc);
