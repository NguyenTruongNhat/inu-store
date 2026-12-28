using INuStore.Domain.Entities.Ticketing;
using INuStore.Domain.Enums;
using INuStore.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace INuStore.Infrastructure.Configurations;

internal sealed class EventConfiguration : IEntityTypeConfiguration<Event>
{
    public void Configure(EntityTypeBuilder<Event> builder)
    {
        builder.ToTable(TableNames.Events);
        builder.HasKey(@event => @event.Id);
        builder.Property(@event => @event.Name).HasMaxLength(256);
        builder.Property(@event => @event.Description).HasMaxLength(2000);
        builder.Property(@event => @event.Category)
            .HasConversion(category => category.Value, value => EventCategory.FromValue(value));
        builder.HasIndex(@event => @event.StartsAtUtc);

        builder.HasOne(@event => @event.Venue)
            .WithMany()
            .HasForeignKey(@event => @event.VenueId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(@event => @event.Performer)
            .WithMany()
            .HasForeignKey(@event => @event.PerformerId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
