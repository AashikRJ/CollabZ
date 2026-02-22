using System;
using System.Collections.Generic;
using Microsoft.AspNetCore.Identity;

namespace Microproject.Entities;
 
public class AppUser : IdentityUser<Guid>
{
    public string DisplayName { get; set; } = default!;
    public Guid? DepartmentId { get; set; }
    public Department? Department { get; set; }
    public bool IsActive { get; set; } = true;
    
 
    // avatar (optional)
    public string? ProfilePictureUrl { get; set; }
 
    public ICollection<Post> Posts { get; set; } = new List<Post>();
    public ICollection<Comment> Comments { get; set; } = new List<Comment>();
}