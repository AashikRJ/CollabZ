using System.Text;
using Microproject.Data;
using Microproject.Entities;
using Microproject.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

/* ---------------- Configuration ---------------- */
if (builder.Environment.IsDevelopment())
{
    builder.Configuration.AddUserSecrets<Program>();
}

/* ---------------- DB: MySQL (Pomelo) ---------------- */
/* ---------------- DB: MySQL (Pomelo) ---------------- */
var connectionString = builder.Environment.IsDevelopment()
    ? "server=localhost;port=3306;database=MicroprojectDb;user=root;password=Aashik123#;SslMode=None;AllowPublicKeyRetrieval=True;UseAffectedRows=false"
    : builder.Configuration.GetConnectionString("Default");

builder.Services.AddDbContext<AppDbContext>(options =>
{
    options.UseMySql(
        connectionString,
        new MySqlServerVersion(new Version(8, 0, 36)),
        mySqlOptions => mySqlOptions.EnableRetryOnFailure()
    );
});

/* ---------------- Identity + JWT ---------------- */
builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection("Jwt"));
builder.Services.AddScoped<ITokenService, TokenService>();

builder.Services.AddIdentityCore<AppUser>(o =>
{
    o.User.RequireUniqueEmail = true;
    o.Password.RequiredLength = 8;
})
.AddRoles<IdentityRole<Guid>>()
.AddEntityFrameworkStores<AppDbContext>()
.AddDefaultTokenProviders()
.AddSignInManager();

var issuer = builder.Configuration["Jwt:Issuer"] ?? "microproject.local";
var audience = builder.Configuration["Jwt:Audience"] ?? "microproject.api";
var signingKey = builder.Configuration["Jwt:SigningKey"] ?? "dev-key-change-me";

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
.AddJwtBearer(o =>
{
    o.RequireHttpsMetadata = false;
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateIssuerSigningKey = true,
        ValidateLifetime = true,
        ValidIssuer = issuer,
        ValidAudience = audience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(signingKey)),
        ClockSkew = TimeSpan.FromMinutes(2)
    };

    o.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var accessToken = context.Request.Query["access_token"];
            if (!string.IsNullOrEmpty(accessToken) &&
                context.HttpContext.Request.Path.StartsWithSegments("/hubs/wall"))
            {
                context.Token = accessToken;
            }
            return Task.CompletedTask;
        }
    };
});

builder.Services.AddAuthorization();

/* ---------------- CORS ---------------- */
builder.Services.AddCors(opts =>
{
    opts.AddPolicy("spa", p => p
        .WithOrigins(
            "http://localhost:5269",
            "http://localhost:5173",
            "http://localhost:3000",
            "https://collab-z-frontend.vercel.app"
        )
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowCredentials()
    );
});

/* ---------------- MVC + Swagger ---------------- */
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "MicroProject", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

/* ---------------- SignalR ---------------- */
builder.Services.AddSignalR();

/* ---------------- Storage ---------------- */
bool hasCloudinary =
    !string.IsNullOrWhiteSpace(builder.Configuration["Cloudinary:CloudName"]) &&
    !string.IsNullOrWhiteSpace(builder.Configuration["Cloudinary:ApiKey"]) &&
    !string.IsNullOrWhiteSpace(builder.Configuration["Cloudinary:ApiSecret"]);

if (hasCloudinary)
{
    builder.Services.AddScoped<IStorageService, CloudinaryStorageService>();
}
else
{
    builder.Services.AddScoped<IStorageService, LocalStorageService>();
}

/* ---------------- App Services ---------------- */
builder.Services.AddScoped<IPostService, PostService>();
builder.Services.AddScoped<ICommentService, CommentService>();
builder.Services.AddScoped<IManagerService, ManagerService>();
builder.Services.AddScoped<IAdminService, AdminService>();
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IEmailTemplateService, EmailTemplateService>();

builder.Services.AddHttpClient("emails", c =>
{
    c.BaseAddress = new Uri("https://api.brevo.com/");
    c.Timeout = TimeSpan.FromSeconds(20);
});

var app = builder.Build();

/* ---------------- Middleware ---------------- */
app.UseCors("spa");

var contentTypeProvider = new FileExtensionContentTypeProvider();
contentTypeProvider.Mappings[".mp4"] = "video/mp4";
contentTypeProvider.Mappings[".webm"] = "video/webm";
contentTypeProvider.Mappings[".ogg"] = "video/ogg";

app.UseStaticFiles(new StaticFileOptions
{
    ContentTypeProvider = contentTypeProvider
});

if (app.Environment.IsDevelopment())
{
    app.UseDeveloperExceptionPage();
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHub<Microproject.Realtime.WallHub>("/hubs/wall");

/* ---------------- DB migrate + seed (SAFE) ---------------- */
using (var scope = app.Services.CreateScope())
{
    try
    {
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
        var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();

        await db.Database.MigrateAsync();
        await Seed.RunAsync(db, users, roles);
    }
    catch (Exception ex)
    {
        // ❗ Prevent app crash during local dev
        Console.WriteLine("⚠️ Database not ready:");
        Console.WriteLine(ex.Message);
    }
}

app.Run();