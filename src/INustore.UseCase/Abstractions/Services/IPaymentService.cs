using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Payment;

namespace INuStore.UseCase.Abstractions.Services;

public interface IPaymentService
{
    Task<Result<Response.PayBookingResponse>> PayBooking(Command.PayBooking request, CancellationToken cancellationToken = default);
    Task<Result> HandleWebhook(byte[] body, string? signature, CancellationToken cancellationToken = default);
}
