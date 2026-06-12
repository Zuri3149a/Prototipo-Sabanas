using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CostosApi.Data;
using CostosApi.Models;

namespace CostosApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class CategoriasProductoController : ControllerBase
    {
        private readonly AppDbContext _context;

        public CategoriasProductoController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetCategorias()
        {
            return Ok(await _context.CategoriasProducto.OrderBy(c => c.Id).ToListAsync());
        }

        [HttpPost]
        public async Task<IActionResult> CrearCategoria([FromBody] CategoriaProducto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Nombre)) return BadRequest("El nombre es obligatorio.");
            
            _context.CategoriasProducto.Add(dto);
            await _context.SaveChangesAsync();
            return Ok(dto);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> EliminarCategoria(int id)
        {
            var categoria = await _context.CategoriasProducto.FindAsync(id);
            if (categoria == null) return NotFound("No encontrada.");

            // Escudo: Si ya hay productos con esta categoría, bloqueamos el borrado
            bool enUso = await _context.ProductosTerminados.AnyAsync(p => p.Categoria == categoria.Nombre);
            if (enUso) return BadRequest("No puedes borrarla porque ya existen productos registrados con esta categoría.");

            _context.CategoriasProducto.Remove(categoria);
            await _context.SaveChangesAsync();
            return Ok(new { Mensaje = "Eliminada" });
        }
    }
}