using AutoMapper;
using INuStore.Contract.Service.V1.Role;
using INuStore.Domain.Entities.Identity;
using INuStore.UseCase.Constants;

namespace INuStore.UseCase.Mappings;

public class RoleProfile : Profile
{
    public RoleProfile()
    {
        CreateMap<Role, Response.RoleResponse>()
            .ForCtorParam(nameof(Response.RoleResponse.RoleId), options => options.MapFrom(role => role.Id));
        CreateMap<Role, Response.RoleDetailResponse>()
            .ForCtorParam(nameof(Response.RoleDetailResponse.RoleId), options => options.MapFrom(role => role.Id))
            .ForCtorParam(nameof(Response.RoleDetailResponse.CreatedAtUtc),
                options => options.MapFrom(role => SpecifyUtc(role.CreatedAtUtc)))
            .ForCtorParam(nameof(Response.RoleDetailResponse.UpdatedAtUtc),
                options => options.MapFrom(role => SpecifyUtc(role.UpdatedAtUtc)))
            .ForCtorParam(nameof(Response.RoleDetailResponse.CreatedAtDisplay),
                options => options.MapFrom(role =>
                    DateTimeFormatter.Format(role.CreatedAtUtc, DateTimeDisplayDefaults.DefaultTimeZoneId)))
            .ForCtorParam(nameof(Response.RoleDetailResponse.UpdatedAtDisplay),
                options => options.MapFrom(role =>
                    DateTimeFormatter.Format(role.UpdatedAtUtc, DateTimeDisplayDefaults.DefaultTimeZoneId)))
            .ForMember(response => response.CreatedByUserName, options => options.Ignore())
            .ForMember(response => response.UpdatedByUserName, options => options.Ignore());
        CreateMap<Command.CreateRole, Role>()
            .ForMember(role => role.Id, options => options.Ignore())
            .ForMember(role => role.Name, options => options.MapFrom(request => request.Name.Trim()))
            .ForMember(role => role.Description, options => options.MapFrom(request => request.Description ?? string.Empty))
            .ForMember(role => role.UserRoles, options => options.Ignore());
    }

    private static DateTime? SpecifyUtc(DateTime? value)
        => value.HasValue ? DateTime.SpecifyKind(value.Value, DateTimeKind.Utc) : null;
}
