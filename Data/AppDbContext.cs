using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microproject.Entities;
 
namespace Microproject.Data
{
    public class AppDbContext : IdentityDbContext<AppUser, IdentityRole<Guid>, Guid>
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }
 
        public DbSet<Post> Posts => Set<Post>();
        public DbSet<PostMedia> Media => Set<PostMedia>();
        public DbSet<Comment> Comments => Set<Comment>();
        public DbSet<Department> Departments => Set<Department>();
        public DbSet<Notification> Notifications => Set<Notification>();
 
        protected override void OnModelCreating(ModelBuilder b)
        {
            base.OnModelCreating(b);

            // ---------- AppUser ----------
            b.Entity<AppUser>(cfg =>
            {
                cfg.HasOne(u => u.Department)
                   .WithMany(d => d.Users)
                   .HasForeignKey(u => u.DepartmentId)
                   .OnDelete(DeleteBehavior.SetNull); // if department goes away, keep user, set null
            });

            // ---------- Department ----------
            b.Entity<Department>(cfg =>
            {
                cfg.HasKey(d => d.Id);
                cfg.Property(d => d.Name).HasMaxLength(128).IsRequired();
            });

            // ---------- Post ----------
            b.Entity<Post>(cfg =>
            {
                cfg.HasKey(p => p.Id);

                cfg.Property(p => p.Title).HasMaxLength(256).IsRequired();
                cfg.Property(p => p.Content).IsRequired();

                // Post -> Author (do NOT cascade delete users into posts)
                cfg.HasOne(p => p.Author)
                   .WithMany(u => u.Posts)
                   .HasForeignKey(p => p.AuthorId)
                   .OnDelete(DeleteBehavior.Restrict);

                // Post -> Department (optional; if department is deleted, keep post and null out)
                cfg.HasOne(p => p.Department)
                   .WithMany()
                   .HasForeignKey(p => p.DepartmentId)
                   .OnDelete(DeleteBehavior.SetNull);

                // Post -> Media (CASCADE)
                cfg.HasMany(p => p.Media)
                   .WithOne(m => m.Post)
                   .HasForeignKey(m => m.PostId)
                   .OnDelete(DeleteBehavior.Cascade);

                // Post -> Comments (CASCADE)
                cfg.HasMany(p => p.Comments)
                   .WithOne(c => c.Post)
                   .HasForeignKey(c => c.PostId)
                   .OnDelete(DeleteBehavior.Cascade);

                // Helpful indexes (+ single-column index needed by MySQL for FK)
                cfg.HasIndex(p => p.DepartmentId);
                cfg.HasIndex(p => p.CreatedAt);
                cfg.HasIndex(p => new { p.Status, p.Visibility });
            });

            // ---------- PostMedia ----------
            b.Entity<PostMedia>(cfg =>
            {
                cfg.HasKey(m => m.Id);
                cfg.Property(m => m.Url).HasMaxLength(1024).IsRequired();
                cfg.Property(m => m.Caption).HasMaxLength(512);
            });

            // ---------- Comment ----------
            b.Entity<Comment>(cfg =>
            {
                cfg.HasKey(c => c.Id);
                cfg.Property(c => c.Content).IsRequired();

                // Comment -> Author (do NOT cascade delete users into comments)
                cfg.HasOne(c => c.Author)
                   .WithMany(u => u.Comments)
                   .HasForeignKey(c => c.AuthorId)
                   .OnDelete(DeleteBehavior.Restrict);

                // Comment -> Post handled via Post mapping (CASCADE)

                // Self reference: Comment (parent) -> Replies (CASCADE)
                cfg.HasOne(c => c.ParentComment)
                   .WithMany(pc => pc.Replies)
                   .HasForeignKey(c => c.ParentCommentId)
                   .OnDelete(DeleteBehavior.Cascade);

                cfg.HasIndex(c => c.CreatedAt);
            });
            b.Entity<Notification>(b =>
            {
                b.HasKey(x => x.Id);
                b.HasIndex(x => new { x.UserId, x.IsRead, x.CreatedAt });
                b.Property(x => x.Type).HasConversion<string>();
            });
        }
    }
}
 