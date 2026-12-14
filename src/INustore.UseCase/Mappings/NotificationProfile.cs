using AutoMapper;
using INuStore.Contract.Service.V1.Notification;
using INuStore.Domain.Entities;

namespace INuStore.UseCase.Mappings;

public sealed class NotificationProfile : Profile
{
    public NotificationProfile()
    {
        CreateProjection<Notification, Response.NotificationListItem>()
            .ForCtorParam(nameof(Response.NotificationListItem.EventType),
                options => options.MapFrom(notification => notification.EventType.ToString()))
            .ForCtorParam(nameof(Response.NotificationListItem.Channel),
                options => options.MapFrom(notification => notification.Channel.ToString()))
            .ForCtorParam(nameof(Response.NotificationListItem.Status),
                options => options.MapFrom(notification => notification.Status.ToString()))
            .ForCtorParam(nameof(Response.NotificationListItem.CreatedAtUtc),
                options => options.MapFrom(notification => AsUtc(notification.CreatedAtUtc)));

        CreateMap<Notification, Response.NotificationDetail>()
            .ForCtorParam(nameof(Response.NotificationDetail.EventType),
                options => options.MapFrom(notification => notification.EventType.ToString()))
            .ForCtorParam(nameof(Response.NotificationDetail.Channel),
                options => options.MapFrom(notification => notification.Channel.ToString()))
            .ForCtorParam(nameof(Response.NotificationDetail.Status),
                options => options.MapFrom(notification => notification.Status.ToString()))
            .ForCtorParam(nameof(Response.NotificationDetail.CreatedAtUtc),
                options => options.MapFrom(notification => AsUtc(notification.CreatedAtUtc)))
            .ForCtorParam(nameof(Response.NotificationDetail.NextAttemptAtUtc),
                options => options.MapFrom(notification => AsUtc(notification.NextAttemptAtUtc)))
            .ForCtorParam(nameof(Response.NotificationDetail.SentAtUtc),
                options => options.MapFrom(notification =>
                    notification.SentAtUtc.HasValue ? AsUtc(notification.SentAtUtc.Value) : (DateTime?)null));
    }

    private static DateTime AsUtc(DateTime value)
        => DateTime.SpecifyKind(value, DateTimeKind.Utc);
}
