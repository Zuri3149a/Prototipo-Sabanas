using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CostosApi.Data;
using CostosApi.Models;

namespace CostosApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ProductosController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ProductosController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/productos/recetas
// GET: api/productos/recetas
        [HttpGet("recetas")]
        public async Task<IActionResult> GetProductosConRecetas()
        {
            try
            {
                var resultado = await _context.ProductosTerminados
                    .Select(p => new {
                        p.Id,
                        p.Nombre,
                        p.Categoria,
                        p.TiempoProduccion,
                        p.StockActual,
                        Receta = _context.RecetaProductos
                            .Where(r => r.ProductoId == p.Id)
                            .Select(r => new {
                                r.Id,
                                r.InsumoId,
                                // Buscamos el nombre directamente en la tabla Insumos
                                NombreInsumo = _context.Insumos
                                    .Where(i => i.Id == r.InsumoId)
                                    .Select(i => i.Nombre)
                                    .FirstOrDefault(),
                                
                                // ⚡ MAGIA: Viajamos a la tabla CategoriasInsumo para sacar la medida real (Metro, Cono, etc.)
                                UnidadInsumo = _context.Insumos
                                    .Where(i => i.Id == r.InsumoId)
                                    .Join(_context.CategoriasInsumo, 
                                          insumo => insumo.CategoriaId, 
                                          categoria => categoria.Id, 
                                          (insumo, categoria) => categoria.Unidad)
                                    .FirstOrDefault(),
                                    
                                r.Cantidad,
                                r.MargenError
                            }).ToList()
                    }).OrderBy(p => p.Id).ToListAsync();

                return Ok(resultado);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error al obtener fichas técnicas: {ex.Message}");
            }
        }

        public class NuevoProductoDto
        {
            public string Nombre { get; set; } = null!;
            public string Categoria { get; set; } = null!;
            public int TiempoProduccion { get; set; }
        }

        // POST: api/productos
        [HttpPost]
        public async Task<IActionResult> CrearProducto([FromBody] NuevoProductoDto dto)
        {
            try
            {
                var nuevoProducto = new ProductoTerminado
                {
                    Nombre = dto.Nombre,
                    Categoria = dto.Categoria,
                    TiempoProduccion = dto.TiempoProduccion,
                    StockActual = 0
                };

                _context.ProductosTerminados.Add(nuevoProducto);
                await _context.SaveChangesAsync();

                return Ok(new { Mensaje = "Producto creado exitosamente.", Producto = nuevoProducto });
            }
            catch (Exception ex)
            {
                var errorReal = ex.InnerException != null ? ex.InnerException.Message : ex.Message;
                return StatusCode(500, $"Detalle del error BD: {errorReal}");
            }
        }

        public class ActualizarRecetaDto
        {
            public int RecetaId { get; set; }
            public decimal Cantidad { get; set; }
            public decimal MargenError { get; set; }
        }

        // PUT: api/productos/recetas/actualizar-lote
        [HttpPut("recetas/actualizar-lote")]
        public async Task<IActionResult> ActualizarRecetaLote([FromBody] List<ActualizarRecetaDto> dto)
        {
            try
            {
                foreach (var item in dto)
                {
                    var receta = await _context.RecetaProductos.FindAsync(item.RecetaId);
                    if (receta != null)
                    {
                        receta.Cantidad = item.Cantidad;
                        receta.MargenError = item.MargenError;
                    }
                }
                await _context.SaveChangesAsync();
                return Ok(new { Mensaje = "Receta completa actualizada." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error al actualizar receta en lote: {ex.Message}");
            }
        }

        public class AgregarInsumoDto
        {
            public int ProductoId { get; set; }
            public int InsumoId { get; set; }
            public decimal Cantidad { get; set; }
            public decimal MargenError { get; set; }
        }

        // POST: api/productos/recetas/agregar
        [HttpPost("recetas/agregar")]
        public async Task<IActionResult> AgregarInsumoReceta([FromBody] AgregarInsumoDto dto)
        {
            try
            {
                var existe = await _context.RecetaProductos.AnyAsync(r => r.ProductoId == dto.ProductoId && r.InsumoId == dto.InsumoId);
                if (existe) return BadRequest("Este insumo ya está registrado en la receta de este producto.");

                var nuevaReceta = new RecetaProducto
                {
                    ProductoId = dto.ProductoId,
                    InsumoId = dto.InsumoId,
                    Cantidad = dto.Cantidad,
                    MargenError = dto.MargenError
                };

                _context.RecetaProductos.Add(nuevaReceta);
                await _context.SaveChangesAsync();

                return Ok(new { Mensaje = "Insumo agregado a la receta exitosamente." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error al agregar insumo: {ex.Message}");
            }
        }

        // ==========================================
        // 🔥 AQUÍ ESTÁ LA RUTA QUE FALTABA (ELIMINAR)
        // ==========================================
        // DELETE: api/productos/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> EliminarProducto(int id)
        {
            try
            {
                // 1. Buscamos el producto en PostgreSQL
                var producto = await _context.ProductosTerminados.FindAsync(id);
                if (producto == null) return NotFound("Producto no encontrado.");

                // 2. Por seguridad, primero borramos los materiales de su receta (Evita error de llave foránea)
                var recetas = _context.RecetaProductos.Where(r => r.ProductoId == id);
                _context.RecetaProductos.RemoveRange(recetas);

                // 3. Eliminamos el producto
                _context.ProductosTerminados.Remove(producto);
                await _context.SaveChangesAsync();

                return Ok(new { Mensaje = "Producto y su ficha técnica eliminados correctamente." });
            }
            catch (DbUpdateException)
            {
                return BadRequest("No se puede eliminar el producto porque ya tienes Pedidos, Ventas u Órdenes de Producción asociadas. Elimina primero esas asociaciones.");
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error crítico al eliminar: {ex.InnerException?.Message ?? ex.Message}");
            }
        }
    }
}