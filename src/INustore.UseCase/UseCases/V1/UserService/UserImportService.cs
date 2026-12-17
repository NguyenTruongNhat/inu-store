using AutoMapper;
using FluentValidation;
using INuStore.Contract.Service.V1.User;
using INuStore.Domain.Entities.Identity;
using INuStore.UseCase.Abstractions.Security;
using INuStore.UseCase.Abstractions.UnitOfWork;

namespace INuStore.UseCase.UseCases.V1.UserService;

public sealed class UserImportService(
    IUnitOfWork unitOfWork, IMapper mapper, IPasswordHasher passwordHasher, IValidator<Command.CreateUser> validator)
{
    // Duplicate checks read current data. A concurrent request can write the same username or email before commit.
    public async Task<IReadOnlyList<Response.ImportUserError>> ImportUsers(
        IReadOnlyList<Command.ImportUserRow> rows,
        IReadOnlyList<Response.ImportUserError> workbookErrors,
        CancellationToken cancellationToken)
    {
        var errors = workbookErrors.ToList();
        var usernames = new List<(int Row, string Value)>();
        var emails = new List<(int Row, string Value)>();

        foreach (var row in rows)
        {
            var validation = await validator.ValidateAsync(row.User, cancellationToken);
            foreach (var failure in validation.Errors)
            {
                if (!workbookErrors.Any(error => error.Row == row.Row && error.Field == failure.PropertyName))
                {
                    errors.Add(new(row.Row, failure.PropertyName, failure.ErrorMessage));
                }
            }

            if (!errors.Any(error => error.Row == row.Row && error.Field == nameof(Command.CreateUser.UserName)))
            {
                usernames.Add((row.Row, row.User.UserName));
            }

            if (!errors.Any(error => error.Row == row.Row && error.Field == nameof(Command.CreateUser.Email)))
            {
                emails.Add((row.Row, row.User.Email));
            }
        }

        await CheckDuplicates(usernames, "UserName", unitOfWork.UserRepository.ExistsByUserNameAsync, errors, cancellationToken);
        await CheckDuplicates(emails, "Email", unitOfWork.UserRepository.ExistsByEmailAsync, errors, cancellationToken);

        if (errors.Count > 0)
        {
            return errors.OrderBy(error => error.Row).ThenBy(error => error.Field).ToArray();
        }

        foreach (var row in rows)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var user = mapper.Map<User>(row.User);
            user.PasswordHash = passwordHasher.Hash(row.User.Password);
            unitOfWork.UserRepository.Add(user);
        }

        return errors;
    }

    private static async Task CheckDuplicates(
        IEnumerable<(int Row, string Value)> values,
        string field,
        Func<string, CancellationToken, Task<bool>> exists,
        List<Response.ImportUserError> errors,
        CancellationToken cancellationToken)
    {
        foreach (var group in values.GroupBy(value => value.Value, StringComparer.OrdinalIgnoreCase))
        {
            var duplicateInFile = group.Count() > 1;
            var existsInDatabase = await exists(group.Key, cancellationToken);
            foreach (var (row, _) in group)
            {
                if (duplicateInFile)
                {
                    errors.Add(new(row, field, "Duplicate value in the workbook."));
                }

                if (existsInDatabase)
                {
                    errors.Add(new(row, field, "Value already exists."));
                }
            }
        }
    }
}
