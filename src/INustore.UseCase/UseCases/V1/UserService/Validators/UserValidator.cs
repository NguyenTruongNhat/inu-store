using FluentValidation;
using INuStore.Contract.Abstractions.Share;
using INuStore.Contract.Service.V1.User;
using INuStore.UseCase.Validation;

namespace INuStore.UseCase.UseCases.V1.UserService.Validators;

public class UpdateUserValidator : AbstractValidator<Command.UpdateUser>
{
    public UpdateUserValidator()
    {
        RuleFor(x => x.UserId)
            .GreaterThan(0).WithMessage("UserId must be greater than 0.");

        RuleFor(x => x.Email == null ? null : x.Email.Trim())
            .Cascade(CascadeMode.Stop)
            .NotEmpty().WithMessage("Email is required.")
            .MaximumLength(254).WithMessage("Email must not exceed 254 characters.")
            .EmailAddress().WithMessage("Email must be a valid email address.")
            .OverridePropertyName(nameof(Command.UpdateUser.Email));
    }
}


public class CreateUserValidator : AbstractValidator<Command.CreateUser>
{
    public CreateUserValidator()
    {
        AccountValidationRules.UserName(RuleFor(request => request.UserName == null ? null : request.UserName.Trim()));
        AccountValidationRules.Email(RuleFor(request => request.Email == null ? null : request.Email.Trim()));
        AccountValidationRules.Password(RuleFor(request => request.Password));
    }
}



internal sealed class GetAllUsersValidator : AbstractValidator<Query.GetAllUsers>
{
    public GetAllUsersValidator()
    {
        RuleFor(request => request.PageIndex).GreaterThanOrEqualTo(1);
        RuleFor(request => request.PageSize)
            .InclusiveBetween(1, PagedResult<Response.UserResponse>.UpperPageSize);

        RuleFor(request => request.PageIndex)
            .Must((request, pageIndex) => (long)pageIndex * request.PageSize <= int.MaxValue)
            .WithMessage("PageIndex multiplied by PageSize must not exceed Int32.MaxValue.");
    }
}

internal sealed class GetUsersLazyValidator : AbstractValidator<Query.GetUsersLazy>
{
    public GetUsersLazyValidator()
    {
        RuleFor(request => request.PageSize)
            .InclusiveBetween(1, PagedResult<Response.UserResponse>.UpperPageSize);

        RuleFor(request => request.AfterId)
            .Must(afterId => afterId is null or > 0)
            .WithMessage("AfterId must be greater than 0 when provided.");
    }
}

public class GetUserByIdValidator : AbstractValidator<Query.GetUserById>
{
    public GetUserByIdValidator()
    {
        RuleFor(x => x.UserId)
            .GreaterThan(7).WithMessage("UserId must be greater than 7.");
    }
}
