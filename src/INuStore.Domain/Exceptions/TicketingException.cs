namespace INuStore.Domain.Exceptions;

public static class TicketingException
{
    public sealed class VenueNotFoundException(int venueId)
        : NotFoundException($"The venue with the id {venueId} was not found.");

    public sealed class PerformerNotFoundException(int performerId)
        : NotFoundException($"The performer with the id {performerId} was not found.");

    public sealed class EventNotFoundException(int eventId)
        : NotFoundException($"The event with the id {eventId} was not found.");

    public sealed class TicketNotFoundException(int ticketId)
        : NotFoundException($"The ticket with the id {ticketId} was not found.");

    public sealed class BookingNotFoundException(Guid bookingId)
        : NotFoundException($"The booking with the id {bookingId} was not found.");

    public sealed class TicketHeldException()
        : ConflictException("The ticket is being held by another booking.");

    public sealed class TicketSoldException()
        : ConflictException("The ticket has already been sold.");

    public sealed class BookingNotPendingException()
        : ConflictException("The booking is no longer pending.");

    public sealed class BookingExpiredException()
        : ConflictException("The booking has expired.");

    public sealed class PaymentInProgressException()
        : ConflictException("A payment is already being processed for this booking.");

    public sealed class PaymentAttemptsExceededException()
        : ConflictException("The booking has reached the maximum number of payment attempts.");

    public sealed class PaymentNotFoundException(string providerPaymentId)
        : NotFoundException($"The payment with the provider id {providerPaymentId} was not found.");

    public sealed class InvalidPaymentWebhookException()
        : BadRequestException("The webhook body is invalid.");

    public sealed class VenueHasEventsException()
        : ConflictException("This venue still has events. Delete its events first.");

    public sealed class EventHasBookingsException()
        : ConflictException("This event has bookings and cannot be deleted.");

    public sealed class TicketPriceLockedException()
        : ConflictException("This ticket is held or booked, so its price is locked.");

    public sealed class EventStartInPastException()
        : BadRequestException("The start time must be in the future.");

    public sealed class EventAlreadyStartedException()
        : BadRequestException("The event has already started.");
}
