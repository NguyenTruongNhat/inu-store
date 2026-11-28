namespace INuStore.UseCase.Exceptions;

public sealed class FileStorageProviderConfigurationException : Exception
{
    public FileStorageProviderConfigurationException()
        : base("FileStorageProvider is missing or unsupported.")
    {
    }
}
