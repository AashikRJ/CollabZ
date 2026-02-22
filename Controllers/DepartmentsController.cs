using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microproject.Data;
using Microproject.Entities;
 
namespace Microproject.Controllers;
 
[ApiController]
[Route("api/[controller]")]
public class DepartmentsController : ControllerBase
{
    private readonly AppDbContext _db;
    public DepartmentsController(AppDbContext db) => _db = db;
 
    // Public so register page can call it without being logged in
    [HttpGet]
    [ProducesResponseType(typeof(List<DepartmentDto>), 200)]
    public async Task<ActionResult<IEnumerable<DepartmentDto>>> GetAll(CancellationToken ct)
    {
        var items = await _db.Departments
            .AsNoTracking()
            .OrderBy(d => d.Name)
            .Select(d => new DepartmentDto(d.Id, d.Name))
            .ToListAsync(ct);
 
        return Ok(items);
    }
 
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(DepartmentDto), 200)]
    [ProducesResponseType(404)]
    public async Task<ActionResult<DepartmentDto>> GetById(Guid id, CancellationToken ct)
    {
        var d = await _db.Departments.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct);
        if (d is null) return NotFound();
        return Ok(new DepartmentDto(d.Id, d.Name));
    }
}
 
public record DepartmentDto(Guid Id, string Name);