// ITokenService.cs
using Microproject.Entities;
 
namespace Microproject.Services;
public interface ITokenService { Task<string> CreateAsync(AppUser user, IEnumerable<string> roles); }