using INuStore.Domain.Entities.Ticketing;
using INuStore.Domain.Enums;
using INuStore.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace INuStore.Infrastructure.Configurations;

internal sealed class PaymentConfiguration : IEntityTypeConfiguration<Payment>
{
    public void Configure(EntityTypeBuilder<Payment> builder)
    {
        builder.ToTable(TableNames.Payments);
        builder.HasKey(payment => payment.Id);
        builder.Property(payment => payment.Amount).HasPrecision(18, 2);
        builder.Property(payment => payment.Status)
            .HasConversion(status => status.Value, value => PaymentStatus.FromValue(value));
        builder.Property(payment => payment.ProviderPaymentId).HasMaxLength(100);
        builder.Property(payment => payment.RowVersion).IsRowVersion();
        builder.HasIndex(payment => payment.ProviderPaymentId).IsUnique();

        builder.HasOne(payment => payment.Booking)
            .WithMany()
            .HasForeignKey(payment => payment.BookingId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
