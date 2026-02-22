using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MicroProject.Migrations
{
    /// <inheritdoc />
    public partial class AddPostModerationNote : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ModerationNote",
                table: "Posts",
                type: "longtext",
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ModerationNote",
                table: "Posts");
        }
    }
}
