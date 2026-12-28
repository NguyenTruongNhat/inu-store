using INuStore.Domain.Entities.Ticketing;
using INuStore.Domain.Enums;
using INuStore.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace INuStore.Infrastructure.Configurations;

internal sealed class TicketConfiguration : IEntityTypeConfiguration<Ticket>
{
    public void Configure(EntityTypeBuilder<Ticket> builder)
    {
        builder.ToTable(TableNames.Tickets);
        builder.HasKey(ticket => ticket.Id);
        builder.Property(ticket => ticket.Price).HasPrecision(18, 2);
        builder.Property(ticket => ticket.Status)
            .HasConversion(status => status.Value, value => TicketStatus.FromValue(value));
        builder.HasIndex(ticket => new { ticket.EventId, ticket.SeatId }).IsUnique();

        builder.HasOne(ticket => ticket.Event)
            .WithMany(@event => @event.Tickets)
            .HasForeignKey(ticket => ticket.EventId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(ticket => ticket.Seat)
            .WithMany()
            .HasForeignKey(ticket => ticket.SeatId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
