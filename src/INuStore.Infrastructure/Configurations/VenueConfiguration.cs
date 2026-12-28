using INuStore.Domain.Entities.Ticketing;
using INuStore.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace INuStore.Infrastructure.Configurations;

internal sealed class VenueConfiguration : IEntityTypeConfiguration<Venue>
{
    public void Configure(EntityTypeBuilder<Venue> builder)
    {
        builder.ToTable(TableNames.Venues);
        builder.HasKey(venue => venue.Id);
        builder.Property(venue => venue.Name).HasMaxLength(256);
        builder.Property(venue => venue.City).HasMaxLength(100);
        builder.Property(venue => venue.Address).HasMaxLength(500);
    }
}
