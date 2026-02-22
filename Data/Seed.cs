using Microproject.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
 
namespace Microproject.Data;
 
public static class Seed
{
    public static async Task RunAsync(AppDbContext db, UserManager<AppUser> users, RoleManager<IdentityRole<Guid>> roles)
    {
        foreach (var r in new[] { "User", "Manager", "Admin" })
        {
            if (!await roles.RoleExistsAsync(r))
                await roles.CreateAsync(new IdentityRole<Guid>(r));
        }
 
        if (!await db.Departments.AnyAsync())
        {
            db.Departments.AddRange(
                new Department { Id = Guid.NewGuid(), Name = "Engineering" },
                new Department { Id = Guid.NewGuid(), Name = "Marketing" }
            );
            await db.SaveChangesAsync();
        }
 
        async Task EnsureUser(string email, string displayName, string role)
        {
            var u = await users.FindByEmailAsync(email);
            if (u == null)
            {
                u = new AppUser
                {
                    Id = Guid.NewGuid(),
                    UserName = email,
                    Email = email,
                    EmailConfirmed = true,
                    DisplayName = displayName,
                    IsActive = true
                };
                await users.CreateAsync(u, "Change_me_123!");
            }
            if (!await users.IsInRoleAsync(u, role))
                await users.AddToRoleAsync(u, role);
        }
 
        await EnsureUser("admin@wall.local", "Admin", "Admin");
        await EnsureUser("manager@wall.local", "Manager", "Manager");
        await EnsureUser("user@wall.local", "User", "User");
    }
}