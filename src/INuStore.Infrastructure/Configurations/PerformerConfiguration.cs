using INuStore.Domain.Entities.Ticketing;
using INuStore.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace INuStore.Infrastructure.Configurations;

internal sealed class PerformerConfiguration : IEntityTypeConfiguration<Performer>
{
    public void Configure(EntityTypeBuilder<Performer> builder)
    {
        builder.ToTable(TableNames.Performers);
        builder.HasKey(performer => performer.Id);
        builder.Property(performer => performer.Name).HasMaxLength(256);
        builder.Property(performer => performer.Description).HasMaxLength(2000);
    }
}
