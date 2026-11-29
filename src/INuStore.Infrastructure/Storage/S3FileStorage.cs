using Amazon.S3;
using Amazon.S3.Model;
using INuStore.Domain.Entities.Files;
using INuStore.Infrastructure.DependencyInjection.Options;
using INuStore.UseCase.Abstractions.Storage;
using Microsoft.Extensions.Options;

namespace INuStore.Infrastructure.Storage;

public sealed class S3FileStorage(IAmazonS3 client, IOptions<S3StorageOptions> options) : IFileStorage
{
    public FileStorageProvider Provider => FileStorageProvider.S3;
    private readonly string _bucketName = options.Value.BucketName;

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
}
