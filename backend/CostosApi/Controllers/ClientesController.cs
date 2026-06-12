using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CostosApi.Data;
using CostosApi.Models;

namespace CostosApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ClientesController : ControllerBase
    {
        private readonly AppDbContext _context;
        public ClientesController(AppDbContext context) { _context = context; }

        [HttpGet]
        public async Task<IActionResult> GetClientes() => Ok(await _context.Clientes.OrderByDescending(c => c.Id).ToListAsync());

        [HttpPost]
        public async Task<IActionResult> CrearCliente([FromBody] Cliente dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Nombre)) return BadRequest("El nombre es obligatorio.");
            _context.Clientes.Add(dto);
            await _context.SaveChangesAsync();
            return Ok(dto);
        }
    }
}