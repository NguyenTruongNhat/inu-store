using System.Net;
using System.Net.Mime;
using System.Text;
using Amazon.S3;
using Amazon.S3.Model;
using INuStore.Domain.Entities.Files;
using INuStore.Infrastructure.DependencyInjection.Options;
using INuStore.UseCase.Abstractions.Storage;
using Microsoft.Extensions.Options;
using Microsoft.Net.Http.Headers;

namespace INuStore.Infrastructure.Storage;

public sealed class S3FileStorage(IAmazonS3 client, IOptions<S3StorageOptions> options) : IFileStorage, IPresignedFileStorage
{
    public FileStorageProvider Provider => FileStorageProvider.S3;
    private readonly string _bucketName = options.Value.BucketName;

    /// <summary>
    /// User-defined Metadata
    /// IMPORTANCE: All of custom metadata headers of S3 start with "x-amz-meta-"
    /// </summary>
    private const string OriginalNameHeader = "x-amz-meta-original-name";

    public async Task<long> SaveAsync(string key, Stream content, CancellationToken cancellationToken)
    {
        var size = content.Length - content.Position;

        var request = new PutObjectRequest
        {
            BucketName = _bucketName,
            Key = key,
            InputStream = content,
            AutoCloseStream = false
        };

        await client.PutObjectAsync(request, cancellationToken);

        return size;
    }

    public async Task DeleteAsync(string key, CancellationToken cancellationToken)
    {
        var request = new DeleteObjectRequest
        {
            BucketName = _bucketName,
            Key = key
        };

        await client.DeleteObjectAsync(request, cancellationToken);
    }

    public async Task<FileReadResult?> OpenReadAsync(string key, CancellationToken cancellationToken)
    {
        var request = new GetObjectRequest
        {
            BucketName = _bucketName,
            Key = key
        };

        try
        {
            var response = await client.GetObjectAsync(request, cancellationToken);

            return new FileReadResult(response.ResponseStream, response);
        }
        catch (AmazonS3Exception exception) when (exception.ErrorCode == "NoSuchKey")
        {
            return null;
        }
    }

    public async Task<PresignedPut> CreateUploadUrlAsync(string key, string fileName, string contentType, DateTimeOffset expiresAtUtc)
    {
        var encodedName = Convert.ToBase64String(Encoding.UTF8.GetBytes(fileName));

        var request = new GetPreSignedUrlRequest
        {
            BucketName = _bucketName,
            Key = key,
            Verb = HttpVerb.PUT,
            Expires = expiresAtUtc.UtcDateTime,
            ContentType = contentType
        };

        request.Headers["If-None-Match"] = "*"; // IMPORTANCE: Prevent overwriting existing objects, only allow upload if the object does not exist yet.
        request.Headers[OriginalNameHeader] = encodedName;

        var url = await client.GetPreSignedURLAsync(request);

        return new PresignedPut(url, new Dictionary<string, string>
        {
            ["Content-Type"] = contentType,
            ["If-None-Match"] = "*",
            [OriginalNameHeader] = encodedName
        });
    }

    /// <summary>
    /// Retrieves metadata for an object in the configured S3 bucket with out downloading it.
    /// </summary>
    /// <param name="key">The object key.</param>
    /// <param name="cancellationToken">The token to observe while retrieving the metadata.</param>
    /// <returns>The object metadata, or <see langword="null"/> when the object is not found.</returns>
    public async Task<PresignedObject?> GetMetadataAsync(string key, CancellationToken cancellationToken)
    {
        try
        {
            var response = await client.GetObjectMetadataAsync(_bucketName, key, cancellationToken);

            string? fileName = GetEncodedName(response);

            return new PresignedObject(
                fileName,
                response.Headers.ContentType ?? MediaTypeNames.Application.Octet,
                response.Headers.ContentLength);
        }
        catch (AmazonS3Exception exception) when (exception.StatusCode == HttpStatusCode.NotFound)
        {
            return null;
        }
    }

    private static string? GetEncodedName(GetObjectMetadataResponse response)
    {
        var encodedName = response.Metadata.Keys.Contains(OriginalNameHeader, StringComparer.OrdinalIgnoreCase)
            ? response.Metadata[OriginalNameHeader]
            : null;

        var fileName = encodedName is null
            ? null
            : Encoding.UTF8.GetString(Convert.FromBase64String(encodedName));
        return fileName;
    }

    public Task<string> CreateReadUrlAsync(string key, string fileName, string? previewContentType, DateTimeOffset expiresAtUtc)
    {
        // IMPORTANCE: This header is used to control how the file is presented to the user (inline or attachment) and to specify the filename for download.
        var disposition = new ContentDispositionHeaderValue(previewContentType is null ? "attachment" : "inline")
        {
            FileName = "download",
            FileNameStar = fileName
        };

        var request = new GetPreSignedUrlRequest
        {
            BucketName = _bucketName,
            Key = key,
            Verb = HttpVerb.GET,
            Expires = expiresAtUtc.UtcDateTime,
            ResponseHeaderOverrides = new ResponseHeaderOverrides
            {
                ContentType = previewContentType ?? MediaTypeNames.Application.Octet,
                ContentDisposition = disposition.ToString()
            }
        };

        return client.GetPreSignedURLAsync(request);
    }


}
