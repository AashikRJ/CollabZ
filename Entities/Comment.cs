using System;
using System.Collections.Generic;
 
namespace Microproject.Entities;
 
public class Comment
{
    public Guid Id { get; set; }
    public Guid PostId { get; set; }
    public Post Post { get; set; } = default!;
    public Guid AuthorId { get; set; }
    public AppUser Author { get; set; } = default!;
    public string Content { get; set; } = default!;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
 
    // threaded replies (reply to comments/replies)
    public Guid? ParentCommentId { get; set; }
    public Comment? ParentComment { get; set; }
    public ICollection<Comment> Replies { get; set; } = new List<Comment>();
 
    public bool IsDeleted { get; set; }
}