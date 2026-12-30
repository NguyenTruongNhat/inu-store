using INuStore.Domain.Entities.Ticketing;
using INuStore.UseCase.Abstractions.Repositories;

namespace INuStore.Infrastructure.Repositories;

public sealed class PaymentRepository(ApplicationDbContext context)
    : RepositoryBase<Payment, Guid>(context), IPaymentRepository
{
}
