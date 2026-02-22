using System;
using System.Collections.Generic;
 
namespace Microproject.Entities;
 
public class Department
{
    public Guid Id { get; set; }
    public string Name { get; set; } = default!;
    public ICollection<AppUser> Users { get; set; } = new List<AppUser>();
    public ICollection<Post> Posts { get; set; } = new List<Post>();
}