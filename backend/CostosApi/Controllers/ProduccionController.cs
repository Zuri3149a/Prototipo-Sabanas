using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CostosApi.Data;
using CostosApi.Models;
using System;

namespace CostosApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ProduccionController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ProduccionController(AppDbContext context)
        {
            _context = context;
        }

        public class ProcesarProduccionDto
        {
            public int ProductoId { get; set; }
            public int CantidadAFabricar { get; set; }
        }
// GET: api/produccion/historial (NUEVO: Para listar las producciones pasadas)
        [HttpGet("historial")]
        public async Task<IActionResult> GetHistorial()
        {
            try
            {
                var historial = await _context.DetalleOrdenProduccion
                    .Select(d => new {
                        Id = d.OrdenId,
                        Numero = _context.OrdenesProduccion.Where(o => o.Id == d.OrdenId).Select(o => o.Numero).FirstOrDefault(),
                        Producto = _context.ProductosTerminados.Where(p => p.Id == d.ProductoId).Select(p => p.Nombre).FirstOrDefault(),
                        Cantidad = d.Cantidad,
                        CostoTotal = d.CostoTotalBs
                    })
                    .OrderByDescending(h => h.Id)
                    .ToListAsync();

                return Ok(historial);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error al obtener historial: {ex.Message}");
            }
        }
        [HttpPost("procesar")]
        public async Task<IActionResult> Procesar([FromBody] ProcesarProduccionDto dto)
        {
            if (dto.CantidadAFabricar <= 0) 
                return BadRequest(new { Mensaje = "La cantidad a fabricar debe ser mayor a 0." });

            var producto = await _context.ProductosTerminados.FindAsync(dto.ProductoId);
            if (producto == null) return NotFound(new { Mensaje = "Producto no encontrado." });

            var receta = await _context.RecetaProductos.Where(r => r.ProductoId == dto.ProductoId).ToListAsync();
            if (!receta.Any()) return BadRequest(new { Mensaje = "Este producto no tiene una receta configurada." });

            decimal costoTotalMp = 0;

            foreach (var item in receta)
            {
                var insumo = await _context.Insumos.FindAsync(item.InsumoId);
                if (insumo == null) continue;

                decimal cantidadRequeridaUnitaria = item.Cantidad * (1 + (item.MargenError / 100m));
                decimal cantidadRequeridaTotal = cantidadRequeridaUnitaria * dto.CantidadAFabricar;

                if (insumo.StockActual < cantidadRequeridaTotal)
                {
                    return BadRequest(new { Mensaje = $"Falta stock de {insumo.Nombre}. Se requieren {cantidadRequeridaTotal} pero solo hay {insumo.StockActual}." });
                }

                insumo.StockActual -= cantidadRequeridaTotal;
                costoTotalMp += cantidadRequeridaTotal * insumo.PrecioUnitario;
            }

            producto.StockActual += dto.CantidadAFabricar;

            decimal costoMo = (producto.TiempoProduccion * 0.26m) * dto.CantidadAFabricar;
            decimal costoCif = 27.88m * dto.CantidadAFabricar;
            decimal costoTotal = costoTotalMp + costoMo + costoCif;

            var nuevaOrden = new OrdenProduccion
            {
                Numero = $"ORD-{DateTime.Now:yyyyMMdd-HHmm}",
                TipoOrden = "anticipada",
                Estado = "completada" 
            };
            
            _context.OrdenesProduccion.Add(nuevaOrden);
            await _context.SaveChangesAsync(); 

            var detalle = new DetalleOrdenProduccion
            {
                OrdenId = nuevaOrden.Id,
                ProductoId = producto.Id,
                Cantidad = dto.CantidadAFabricar,
                CostoMpBs = costoTotalMp,
                CostoMoBs = costoMo,
                CostoCifBs = costoCif,
                CostoTotalBs = costoTotal
            };

            _context.DetalleOrdenProduccion.Add(detalle);
            await _context.SaveChangesAsync(); 

            return Ok(new
            {
                orden = nuevaOrden.Numero,
                costoMpBs = costoTotalMp,
                costoTotalBs = costoTotal,
                costoUnitario = costoTotal / dto.CantidadAFabricar
            });
        }
        // DELETE: api/productos/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> EliminarProducto(int id)
        {
            try
            {
                // Buscamos el producto
                var producto = await _context.ProductosTerminados.FindAsync(id);
                if (producto == null) return NotFound("Producto no encontrado.");

                // IMPORTANTE: Primero borramos sus recetas vinculadas para no dejar "datos huérfanos"
                var recetas = _context.RecetaProductos.Where(r => r.ProductoId == id);
                _context.RecetaProductos.RemoveRange(recetas);

                // Ahora borramos el producto
                _context.ProductosTerminados.Remove(producto);
                await _context.SaveChangesAsync();

                return Ok(new { Mensaje = "Producto y su ficha técnica eliminados correctamente." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error al eliminar: {ex.Message}");
            }
        }
        
    }
}