using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MicroProject.Migrations
{
    /// <inheritdoc />
    public partial class AddPostMediaType : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "DurationSeconds",
                table: "Media",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PosterUrl",
                table: "Media",
                type: "longtext",
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<int>(
                name: "Type",
                table: "Media",
                type: "int",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DurationSeconds",
                table: "Media");

            migrationBuilder.DropColumn(
                name: "PosterUrl",
                table: "Media");

            migrationBuilder.DropColumn(
                name: "Type",
                table: "Media");
        }
    }
}
