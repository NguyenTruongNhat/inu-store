using INuStore.Domain.Entities.Ticketing;
using INuStore.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace INuStore.Infrastructure.Configurations;

internal sealed class SeatConfiguration : IEntityTypeConfiguration<Seat>
{
    public void Configure(EntityTypeBuilder<Seat> builder)
    {
        builder.ToTable(TableNames.Seats);
        builder.HasKey(seat => seat.Id);
        builder.Property(seat => seat.Row).HasMaxLength(10);
        builder.HasIndex(seat => new { seat.VenueId, seat.Row, seat.Number }).IsUnique();

        builder.HasOne(seat => seat.Venue)
            .WithMany(venue => venue.Seats)
            .HasForeignKey(seat => seat.VenueId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
