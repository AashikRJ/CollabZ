using System;
using System.Collections.Generic;
 
namespace Microproject.Entities;
 
public class Post
{
    public Guid Id { get; set; }
    public string Title { get; set; } = default!;
    public string Content { get; set; } = default!;
    public Guid AuthorId { get; set; }
    public AppUser Author { get; set; } = default!;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? UpdatedAt { get; set; }
 
    public PostStatus Status { get; set; } = PostStatus.Pending;

    public Guid? ModeratedById { get; set; }
    public DateTimeOffset? ModeratedAt { get; set; }
    public string? RejectionReason { get; set; }

    public PostVisibility Visibility { get; set; } = PostVisibility.Public;
    public bool IsArchived { get; set; } = false;
 
    public Guid? DepartmentId { get; set; }
    public Department? Department { get; set; }
 
    // pinning
    public bool IsPinned { get; set; }
    public Guid? PinnedById { get; set; }
    public AppUser? PinnedBy { get; set; }
    public DateTimeOffset? PinnedAt { get; set; }
    public string? ModerationNote{ get; set; }
 
    public ICollection<PostMedia> Media { get; set; } = new List<PostMedia>();
    public ICollection<Comment> Comments { get; set; } = new List<Comment>();
}