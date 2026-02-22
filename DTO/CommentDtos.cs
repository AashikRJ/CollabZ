using System.ComponentModel.DataAnnotations;
 
namespace Microproject.DTO
{
    public record CommentCreateDto(
        [Required] Guid PostId,
        [Required] string Content,
        Guid? ParentCommentId
    );
 
    public record CommentDto(
        Guid Id,
        Guid PostId,
        Guid? ParentCommentId,
        string Content,
        Guid AuthorId,
        string AuthorName,
        string? AuthorAvatarUrl,
        DateTimeOffset CreatedAt,
        List<CommentDto> Replies
    );
}