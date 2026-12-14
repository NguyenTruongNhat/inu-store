using AutoMapper;
using AutoMapper.QueryableExtensions;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Notification;
using INuStore.Domain.Enums;
using INuStore.Domain.Exceptions;
using INuStore.UseCase.Abstractions.Repositories;
using INuStore.UseCase.Abstractions.Services;
using INuStore.UseCase.Abstractions.UnitOfWork;
using Microsoft.EntityFrameworkCore;

namespace INuStore.UseCase.UseCases.V1.NotificationService;

public sealed class NotificationService(IUnitOfWork unitOfWork, IMapper mapper) : INotificationService
{
    private readonly INotificationRepository _notificationRepository = unitOfWork.NotificationRepository;

    public async Task<Result<PagedResult<Response.NotificationListItem>>> GetNotifications(
        Query.GetNotifications request, CancellationToken cancellationToken = default)
    {
        var query = _notificationRepository.FindAll();
        var totalCount = await query.CountAsync(cancellationToken);
        var items = await query
            .OrderByDescending(notification => notification.CreatedAtUtc)
            .ThenByDescending(notification => notification.Id)
            .Skip((request.PageIndex - 1) * request.PageSize)
            .Take(request.PageSize)
            .ProjectTo<Response.NotificationListItem>(mapper.ConfigurationProvider)
            .ToListAsync(cancellationToken);

        var page = PagedResult<Response.NotificationListItem>.Create(
            items, request.PageIndex, request.PageSize, totalCount);

        return Result.Success(page);
    }

    public async Task<Result<Response.GetNotificationByIdResponse>> GetNotificationById(
        Query.GetNotificationById request, CancellationToken cancellationToken = default)
    {
        var notification = await _notificationRepository.FindByIdAsync(request.NotificationId, cancellationToken)
            ?? throw new NotificationException.NotificationNotFoundException(request.NotificationId);

        var detail = mapper.Map<Response.NotificationDetail>(notification);
        return Result.Success(new Response.GetNotificationByIdResponse(detail));
    }

    public async Task<Result> UpdateNotificationBody(
        Command.UpdateNotificationBody request, CancellationToken cancellationToken = default)
    {
        var notification = await _notificationRepository.FindByIdAsync(request.NotificationId, cancellationToken)
            ?? throw new NotificationException.NotificationNotFoundException(request.NotificationId);

        if (notification.Status != NotificationStatus.Pending)
        {
            throw new NotificationException.NotificationNotPendingException();
        }

        notification.Body = request.Body;
        return Result.Success();
    }
}
