// TokenService.cs
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microproject.Entities;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
 
namespace Microproject.Services;
 
public class JwtOptions
{
    public string Issuer { get; set; } = default!;
    public string Audience { get; set; } = default!;
    public string SigningKey { get; set; } = default!;
}
 
public class TokenService : ITokenService
{
    private readonly JwtOptions _opts;
    public TokenService(IOptions<JwtOptions> opts) { _opts = opts.Value; }
 
    public Task<string> CreateAsync(AppUser user, IEnumerable<string> roles)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email!),
            new("name", user.DisplayName)
        };
        claims.AddRange(roles.Select(r => new Claim(ClaimTypes.Role, r)));
 
        var creds = new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_opts.SigningKey)), SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(_opts.Issuer, _opts.Audience, claims,
            notBefore: DateTime.UtcNow, expires: DateTime.UtcNow.AddHours(12), signingCredentials: creds);
 
        return Task.FromResult(new JwtSecurityTokenHandler().WriteToken(token));
    }
}