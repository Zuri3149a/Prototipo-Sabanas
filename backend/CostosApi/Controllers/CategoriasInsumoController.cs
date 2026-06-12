using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CostosApi.Data;
using CostosApi.Models;

namespace CostosApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class CategoriasInsumoController : ControllerBase
    {
        private readonly AppDbContext _context;

        public CategoriasInsumoController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/categoriasinsumo
        [HttpGet]
        public async Task<IActionResult> GetCategorias()
        {
            var categorias = await _context.CategoriasInsumo.OrderBy(c => c.Id).ToListAsync();
            return Ok(categorias);
        }

        // POST: api/categoriasinsumo
        [HttpPost]
        public async Task<IActionResult> CrearCategoria([FromBody] CategoriaInsumo nuevaCategoria)
        {
            if (string.IsNullOrWhiteSpace(nuevaCategoria.Nombre) || string.IsNullOrWhiteSpace(nuevaCategoria.Unidad))
                return BadRequest("El nombre y la unidad son obligatorios.");

            _context.CategoriasInsumo.Add(nuevaCategoria);
            await _context.SaveChangesAsync();
            return Ok(nuevaCategoria);
        }

        // DELETE: api/categoriasinsumo/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> EliminarCategoria(int id)
        {
            var categoria = await _context.CategoriasInsumo.FindAsync(id);
            if (categoria == null) return NotFound("Categoría no encontrada.");

            // Escudo: No borrar si hay insumos usándola
            bool enUso = await _context.Insumos.AnyAsync(i => i.CategoriaId == id);
            if (enUso) return BadRequest("No puedes borrar esta categoría porque hay insumos registrados en ella.");

            _context.CategoriasInsumo.Remove(categoria);
            await _context.SaveChangesAsync();
            return Ok(new { Mensaje = "Categoría eliminada." });
        }
    }
}