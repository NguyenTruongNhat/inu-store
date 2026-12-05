//using FluentValidation;
//using INuStore.Contract.Service.V1.File;

//namespace INuStore.UseCase.UseCases.V1.FileService.Validators;

//internal sealed class StartMultipartUploadRequestValidator : AbstractValidator<StartMultipartUploadRequest>
//{
//    public StartMultipartUploadRequestValidator(IValidator<CreatePresignedUploadRequest> fileValidator)
//    {
//        RuleFor(request => request.File).NotNull().SetValidator(fileValidator);
//        RuleFor(request => request.Size).InclusiveBetween(1L, MultipartUploadService.MaxFileSize);
//    }
//}

//internal sealed class MultipartUploadSessionRequestValidator : AbstractValidator<MultipartUploadSessionRequest>
//{
//    public MultipartUploadSessionRequestValidator()
//    {
//        RuleFor(request => request.Id).NotEmpty();
//    }
//}

//internal sealed class SignMultipartPartRequestValidator : AbstractValidator<SignMultipartPartRequest>
//{
//    public SignMultipartPartRequestValidator()
//    {
//        RuleFor(request => request.PartNumber).InclusiveBetween(1, MultipartUploadService.MaxPartCount);
//    }
//}

//internal sealed class CompleteMultipartUploadRequestValidator : AbstractValidator<CompleteMultipartUploadRequest>
//{
//    public CompleteMultipartUploadRequestValidator()
//    {
//        RuleFor(request => request.Parts)
//            .Cascade(CascadeMode.Stop)
//            .NotEmpty()
//            .Must(parts => parts.Count <= MultipartUploadService.MaxPartCount);

//        RuleForEach(request => request.Parts)
//            .Cascade(CascadeMode.Stop)
//            .NotNull()
//            .ChildRules(part =>
//            {
//                part.RuleFor(item => item.PartNumber).InclusiveBetween(1, MultipartUploadService.MaxPartCount);
//                part.RuleFor(item => item.ETag).NotEmpty().MaximumLength(128);
//            });
//    }
//}
