using AutoMapper;
using INuStore.Contract.Service.V1.MediaManagement;
using INuStore.Domain.Entities.Files;

namespace INuStore.UseCase.Mappings;

public sealed class MediaManagementProfile : Profile
{
    public MediaManagementProfile()
    {
        CreateMap<StoredFile, Response.FileListItem>()
            .ForCtorParam(nameof(Response.FileListItem.StorageProvider),
                options => options.MapFrom(file => file.StorageProvider.ToString()));

        CreateMap<StoredFile, Response.FileDetail>()
            .ForCtorParam(nameof(Response.FileDetail.StorageProvider),
                options => options.MapFrom(file => file.StorageProvider.ToString()));
    }
}
