using INuStore.Domain.Entities.Identity;
using INuStore.Domain.Entities.Ticketing;
using INuStore.Domain.Enums;
using INuStore.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace INuStore.Infrastructure.Configurations;

internal sealed class BookingConfiguration : IEntityTypeConfiguration<Booking>
{
    public void Configure(EntityTypeBuilder<Booking> builder)
    {
        builder.ToTable(TableNames.Bookings);
        builder.HasKey(booking => booking.Id);
        builder.Property(booking => booking.Amount).HasPrecision(18, 2);
        builder.Property(booking => booking.Status)
            .HasConversion(status => status.Value, value => BookingStatus.FromValue(value));
        builder.Property(booking => booking.RowVersion).IsRowVersion();

        // Only one confirmed booking is allowed per ticket.
        builder.HasIndex(booking => booking.TicketId)
            .IsUnique()
            .HasFilter("[Status] = 1");

        builder.HasOne(booking => booking.Ticket)
            .WithMany()
            .HasForeignKey(booking => booking.TicketId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<User>()
            .WithMany()
            .HasForeignKey(booking => booking.UserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
