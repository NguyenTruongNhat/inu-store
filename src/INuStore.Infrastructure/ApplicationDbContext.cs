using INuStore.Domain.Entities;
using INuStore.Domain.Entities.Identity;
using INuStore.Domain.Entities.Ticketing;
using Microsoft.EntityFrameworkCore;

namespace INuStore.Infrastructure;

public sealed class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
    {
    }

    protected override void OnModelCreating(ModelBuilder builder)
        => builder.ApplyConfigurationsFromAssembly(AssemblyReference.Assembly);

    public DbSet<User> Users { get; set; }
    public DbSet<Role> Roles { get; set; }
    public DbSet<UserRole> UserRoles { get; set; }
    public DbSet<Notification> Notifications { get; set; }
    public DbSet<ApplicationParameter> ApplicationParameters { get; set; }
    public DbSet<Venue> Venues { get; set; }
    public DbSet<Seat> Seats { get; set; }
    public DbSet<Performer> Performers { get; set; }
    public DbSet<Event> Events { get; set; }
    public DbSet<Ticket> Tickets { get; set; }
    public DbSet<Booking> Bookings { get; set; }
    public DbSet<Payment> Payments { get; set; }

}
