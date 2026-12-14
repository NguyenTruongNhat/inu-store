using FluentValidation;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.Notification;

namespace INuStore.UseCase.UseCases.V1.NotificationService.Validators;

public sealed class GetNotificationsValidator : AbstractValidator<Query.GetNotifications>
{
    private const int MaxPageSize = PagedResult<Response.NotificationListItem>.UpperPageSize;

    public GetNotificationsValidator()
    {
        RuleFor(request => request.PageIndex).InclusiveBetween(1, int.MaxValue / MaxPageSize);
        RuleFor(request => request.PageSize).InclusiveBetween(1, MaxPageSize);
    }
}

public sealed class GetNotificationByIdValidator : AbstractValidator<Query.GetNotificationById>
{
    public GetNotificationByIdValidator()
    {
        RuleFor(request => request.NotificationId).NotEmpty();
    }
}

public sealed class UpdateNotificationBodyValidator : AbstractValidator<Command.UpdateNotificationBody>
{
    public UpdateNotificationBodyValidator()
    {
        RuleFor(request => request.NotificationId).NotEmpty();
        RuleFor(request => request.Body).NotEmpty();
    }
}
