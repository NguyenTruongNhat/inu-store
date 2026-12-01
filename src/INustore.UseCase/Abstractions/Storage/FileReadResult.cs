namespace INuStore.UseCase.Abstractions.Storage;

public sealed record FileReadResult(Stream Content, IDisposable? Owner = null);
