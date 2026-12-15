using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace INuStore.Infrastructure.Migrations;

/// <inheritdoc />
public partial class AddRoleAndPermissionAuditFields : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<DateTime>(
            name: "CreatedAtUtc",
            table: "Roles",
            type: "datetime2",
            nullable: true);

        migrationBuilder.AddColumn<int>(
            name: "CreatedByUserId",
            table: "Roles",
            type: "int",
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "UpdatedAtUtc",
            table: "Roles",
            type: "datetime2",
            nullable: true);

        migrationBuilder.AddColumn<int>(
            name: "UpdatedByUserId",
            table: "Roles",
            type: "int",
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "CreatedAtUtc",
            table: "Permissions",
            type: "datetime2",
            nullable: true);

        migrationBuilder.AddColumn<int>(
            name: "CreatedByUserId",
            table: "Permissions",
            type: "int",
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "UpdatedAtUtc",
            table: "Permissions",
            type: "datetime2",
            nullable: true);

        migrationBuilder.AddColumn<int>(
            name: "UpdatedByUserId",
            table: "Permissions",
            type: "int",
            nullable: true);

        migrationBuilder.UpdateData(
            table: "Roles",
            keyColumn: "Id",
            keyValue: 1,
            columns: new[] { "CreatedAtUtc", "CreatedByUserId", "UpdatedAtUtc", "UpdatedByUserId" },
            values: new object[] { null, null, null, null });

        migrationBuilder.UpdateData(
            table: "Roles",
            keyColumn: "Id",
            keyValue: 2,
            columns: new[] { "CreatedAtUtc", "CreatedByUserId", "UpdatedAtUtc", "UpdatedByUserId" },
            values: new object[] { null, null, null, null });

        migrationBuilder.UpdateData(
            table: "Roles",
            keyColumn: "Id",
            keyValue: 3,
            columns: new[] { "CreatedAtUtc", "CreatedByUserId", "UpdatedAtUtc", "UpdatedByUserId" },
            values: new object[] { null, null, null, null });

        migrationBuilder.UpdateData(
            table: "Roles",
            keyColumn: "Id",
            keyValue: 4,
            columns: new[] { "CreatedAtUtc", "CreatedByUserId", "UpdatedAtUtc", "UpdatedByUserId" },
            values: new object[] { null, null, null, null });

        migrationBuilder.UpdateData(
            table: "Roles",
            keyColumn: "Id",
            keyValue: 5,
            columns: new[] { "CreatedAtUtc", "CreatedByUserId", "UpdatedAtUtc", "UpdatedByUserId" },
            values: new object[] { null, null, null, null });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "CreatedAtUtc",
            table: "Roles");

        migrationBuilder.DropColumn(
            name: "CreatedByUserId",
            table: "Roles");

        migrationBuilder.DropColumn(
            name: "UpdatedAtUtc",
            table: "Roles");

        migrationBuilder.DropColumn(
            name: "UpdatedByUserId",
            table: "Roles");

        migrationBuilder.DropColumn(
            name: "CreatedAtUtc",
            table: "Permissions");

        migrationBuilder.DropColumn(
            name: "CreatedByUserId",
            table: "Permissions");

        migrationBuilder.DropColumn(
            name: "UpdatedAtUtc",
            table: "Permissions");

        migrationBuilder.DropColumn(
            name: "UpdatedByUserId",
            table: "Permissions");
    }
}
