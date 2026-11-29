using System.ComponentModel.DataAnnotations;

namespace INuStore.Infrastructure.DependencyInjection.Options;

public sealed class S3StorageOptions
{
    public const string SectionName = "FileStorage:S3";

    [Required]
    public string BucketName { get; init; } = string.Empty;

    [Required]
    public string Region { get; init; } = string.Empty;

    [Required]
    public string AccessKeyId { get; init; } = string.Empty;

    [Required]
    public string SecretAccessKey { get; init; } = string.Empty;
}
