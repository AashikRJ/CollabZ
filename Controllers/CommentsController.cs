using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microproject.DTO;
using Microproject.Services;
 
namespace Microproject.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class CommentsController : ControllerBase
    {
        private readonly ICommentService _comments;
        public CommentsController(ICommentService comments) => _comments = comments;
 
        private Guid CurrentUserId()
        {
            var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                   ?? User.FindFirst("sub")?.Value;
            return Guid.Parse(sub!);
        }
 
        private bool IsElevated() =>
            User.IsInRole("Admin") || User.IsInRole("Manager");
 
        [HttpPost]
        [Authorize]
        public async Task<ActionResult<CommentDto>> Create([FromBody] CommentCreateDto dto, CancellationToken ct)
        {
            var created = await _comments.CreateAsync(dto, CurrentUserId(), ct);
            return Ok(created);
        }
 
        [HttpGet("by-post/{postId:guid}")]
        [AllowAnonymous] 
        public async Task<ActionResult<List<CommentDto>>> GetByPost(Guid postId, CancellationToken ct)
        {
            var list = await _comments.GetByPostAsync(postId, ct);
            return Ok(list);
        }
 
        [HttpDelete("{id:guid}")]
        [Authorize]
        public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
        {
            try
            {
                var ok = await _comments.DeleteAsync(id, CurrentUserId(), IsElevated(), ct);
                return ok ? NoContent() : NotFound();
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid();
            }
        }
    }
}
 