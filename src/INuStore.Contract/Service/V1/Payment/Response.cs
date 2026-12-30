namespace INuStore.Contract.Service.V1.Payment;

public static class Response
{
    public sealed record PayBookingResponse(Guid PaymentId, string Status);
}
