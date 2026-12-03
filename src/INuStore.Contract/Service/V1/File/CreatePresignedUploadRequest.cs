namespace INuStore.Contract.Service.V1.File;

public sealed record CreatePresignedUploadRequest(string FileName, string ContentType);
