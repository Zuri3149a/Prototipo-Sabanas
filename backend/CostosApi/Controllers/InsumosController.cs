using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CostosApi.Data;
using CostosApi.Models;
using System;
using System.Threading.Tasks;
using System.Linq;

namespace CostosApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class InsumosController : ControllerBase
    {
        private readonly AppDbContext _context;

        public InsumosController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/insumos
        [HttpGet]
        public async Task<IActionResult> GetInsumos()
        {
            try
            {
                // ⚡ Hacemos un JOIN entre Insumos y CategoriasInsumo para rescatar la Unidad
                var insumos = await _context.Insumos
                    .Join(_context.CategoriasInsumo,
                          i => i.CategoriaId,
                          c => c.Id,
                          (i, c) => new {
                              id = i.Id,
                              categoriaId = i.CategoriaId,
                              proveedorId = i.ProveedorId,
                              nombre = i.Nombre,
                              descripcion = i.Descripcion,
                              precioUnitario = i.PrecioUnitario,
                              stockActual = i.StockActual,
                              stockMinimo = i.StockMinimo,
                              creadoEn = i.CreadoEn,
                              actualizadoEn = i.ActualizadoEn,
                              unidad = c.Unidad // 👈 ¡Aquí extraemos la medida (mts, ud, cono)!
                          })
                    .OrderBy(i => i.id)
                    .ToListAsync();

                return Ok(insumos);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error al obtener insumos: {ex.InnerException?.Message ?? ex.Message}");
            }
        }

        // POST: api/insumos
        [HttpPost]
        public async Task<ActionResult<Insumo>> CrearInsumo([FromBody] Insumo nuevoInsumo)
        {
            nuevoInsumo.CreadoEn = DateTime.UtcNow;
            nuevoInsumo.ActualizadoEn = DateTime.UtcNow;
            if (nuevoInsumo.StockMinimo == 0) nuevoInsumo.StockMinimo = 5;

            _context.Insumos.Add(nuevoInsumo);
            await _context.SaveChangesAsync();

            return Ok(nuevoInsumo);
        }

        public class EditarInsumoDto
        {
            public decimal Precio { get; set; }
            public decimal Stock { get; set; }
        }

        // PUT: api/insumos/{id} 
        [HttpPut("{id}")]
        public async Task<IActionResult> EditarInsumo(int id, [FromBody] EditarInsumoDto dto)
        {
            if (dto.Precio < 0 || dto.Stock < 0) return BadRequest("Los valores no pueden ser negativos.");

            try
            {
                var insumo = await _context.Insumos.FindAsync(id);
                if (insumo == null) return NotFound("Insumo no encontrado.");

                insumo.PrecioUnitario = dto.Precio;
                insumo.StockActual = dto.Stock;
                insumo.ActualizadoEn = DateTime.UtcNow; 

                await _context.SaveChangesAsync();

                return Ok(new { Mensaje = "Insumo actualizado exitosamente." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error al guardar: {ex.Message}");
            }
        }

        // DELETE: api/insumos/{id} 
        [HttpDelete("{id}")]
        public async Task<IActionResult> EliminarInsumo(int id)
        {
            try
            {
                var insumo = await _context.Insumos.FindAsync(id);
                if (insumo == null) return NotFound("El insumo ya no existe.");

                bool usadoEnReceta = await _context.RecetaProductos.AnyAsync(r => r.InsumoId == id);
                if (usadoEnReceta) 
                {
                    return BadRequest("No puedes eliminar este insumo porque se está utilizando en la Receta de un Producto Terminado. Elimínalo de la receta primero.");
                }

                _context.Insumos.Remove(insumo);
                await _context.SaveChangesAsync();

                return Ok(new { Mensaje = "Insumo eliminado correctamente." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error al eliminar en BD: {ex.Message}");
            }
        }
    }
}