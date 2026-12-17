using System.IO.Compression;
using System.Xml;
using ClosedXML.Excel;
using DocumentFormat.OpenXml.Packaging;
using INuStore.Contract.Service.V1.User;

namespace INuStore.API.Files;

internal static class UserWorkbookReader
{
    private const int MaxRows = 200;
    private const int MaxExpandedSize = 16 * 1024 * 1024;

    public static (List<Command.ImportUserRow> Rows, List<Response.ImportUserError> Errors) Read(
        Stream stream, CancellationToken cancellationToken)
    {
        try
        {
            using (var archive = new ZipArchive(stream, ZipArchiveMode.Read, leaveOpen: true))
            {
                if (archive.Entries.Sum(entry => entry.Length) > MaxExpandedSize)
                {
                    throw new InvalidDataException("The workbook exceeds the expanded size limit.");
                }
            }

            stream.Position = 0;
            using var workbook = new XLWorkbook(stream);
            return ReadRows(workbook, cancellationToken);
        }
        catch (Exception exception) when (exception is OpenXmlPackageException or XmlException
            or FileFormatException or ArgumentException or FormatException or KeyNotFoundException or NotSupportedException)
        {
            throw new InvalidDataException("The workbook could not be read as an .xlsx file.", exception);
        }
    }

    private static (List<Command.ImportUserRow> Rows, List<Response.ImportUserError> Errors) ReadRows(
        XLWorkbook workbook, CancellationToken cancellationToken)
    {
        if (!workbook.Worksheets.TryGetWorksheet("Users", out var sheet))
        {
            throw new InvalidDataException("The workbook must have a Users worksheet.");
        }

        var usernameColumn = FindColumn(sheet.Row(1), "Username");
        var emailColumn = FindColumn(sheet.Row(1), "Email");
        var passwordColumn = FindColumn(sheet.Row(1), "Password");
        var rows = new List<Command.ImportUserRow>();
        var errors = new List<Response.ImportUserError>();

        foreach (var row in sheet.RowsUsed().Where(row => row.RowNumber() > 1))
        {
            cancellationToken.ThrowIfCancellationRequested();
            var username = row.Cell(usernameColumn);
            var email = row.Cell(emailColumn);
            var password = row.Cell(passwordColumn);
            if (row.IsEmpty())
            {
                continue;
            }

            if (rows.Count == MaxRows)
            {
                throw new InvalidDataException("The workbook exceeds 200 data rows.");
            }

            var rowNumber = row.RowNumber();
            var user = new Command.CreateUser(
                ReadCell(username, rowNumber, "UserName", errors).Trim(),
                ReadCell(email, rowNumber, "Email", errors).Trim(),
                ReadCell(password, rowNumber, "Password", errors));
            rows.Add(new(rowNumber, user));
        }

        if (rows.Count == 0)
        {
            throw new InvalidDataException("The workbook contains no user rows.");
        }

        return (rows, errors);
    }

    private static int FindColumn(IXLRow header, string name)
    {
        var matches = header.CellsUsed()
            .Where(cell => !cell.HasFormula && cell.DataType == XLDataType.Text
                && string.Equals(cell.GetString().Trim(), name, StringComparison.OrdinalIgnoreCase))
            .ToArray();

        return matches.Length == 1
            ? matches[0].Address.ColumnNumber
            : throw new InvalidDataException($"The header must contain exactly one {name} column.");
    }

    private static string ReadCell(IXLCell cell, int row, string field, List<Response.ImportUserError> errors)
    {
        if (cell.HasFormula)
        {
            errors.Add(new(row, field, "Formulas are not allowed."));
            return string.Empty;
        }

        if (cell.DataType is not (XLDataType.Text or XLDataType.Blank or XLDataType.Number))
        {
            errors.Add(new(row, field, "Enter a text value."));
            return string.Empty;
        }

        return cell.GetString();
    }
}
