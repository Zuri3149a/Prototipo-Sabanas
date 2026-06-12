using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CostosApi.Data;
using CostosApi.Models;

namespace CostosApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class PedidosController : ControllerBase
    {
        private readonly AppDbContext _context;

        public PedidosController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/pedidos
        [HttpGet]
        public async Task<IActionResult> GetPedidos()
        {
            var lista = await _context.PedidosCliente
                .Select(p => new {
                    p.Id,
                    ClienteNombre = _context.Clientes.Where(c => c.Id == p.ClienteId).Select(c => c.Nombre).FirstOrDefault(),
                    p.FechaEntrega,
                    p.Estado,
                    p.TotalBs,
                    Cantidad = _context.DetallesPedidoCliente.Where(d => d.PedidoId == p.Id).Select(d => d.Cantidad).FirstOrDefault()
                })
                .OrderByDescending(p => p.Id)
                .ToListAsync();

            return Ok(lista);
        }

        public class PedidoDetalleDto
        {
            public int ProductoId { get; set; }
            public int Cantidad { get; set; }
            public decimal PrecioUnitario { get; set; }
        }

        public class CrearPedidoDto
        {
            public int ClienteId { get; set; }
            public DateTime? FechaEntrega { get; set; }
            public List<PedidoDetalleDto> Detalles { get; set; } = new();
        }

        // POST: api/pedidos (Registra el pedido y descuenta Materia Prima del Almacén)
        [HttpPost]
        public async Task<IActionResult> CrearPedido([FromBody] CrearPedidoDto dto)
        {
            try
            {
                if (dto.Detalles == null || !dto.Detalles.Any())
                    return BadRequest("El pedido debe contener al menos un producto.");

                decimal totalPedido = 0;

                // 1. Calcular totales y descontar INSUMOS automáticamente por receta
                foreach (var det in dto.Detalles)
                {
                    totalPedido += det.Cantidad * det.PrecioUnitario;

                    // Buscamos la receta (Ficha Técnica) de este producto
                    var receta = await _context.RecetaProductos
                        .Where(r => r.ProductoId == det.ProductoId)
                        .ToListAsync();

                    // Descontamos del almacén cada material involucrado
                    foreach (var itemReceta in receta)
                    {
                        var insumo = await _context.Insumos.FindAsync(itemReceta.InsumoId);
                        if (insumo != null)
                        {
                            // Cantidad con merma * cantidad de sábanas pedidas
                            decimal cantidadRequeridaTotal = itemReceta.Cantidad * (1 + (itemReceta.MargenError / 100m)) * det.Cantidad;
                            
                            // Restamos del stock de telas/hilos/elásticos
                            insumo.StockActual -= cantidadRequeridaTotal; 
                        }
                    }
                }

                // 2. Guardar el Pedido
                var nuevoPedido = new PedidoCliente
                {
                    ClienteId = dto.ClienteId,
                    FechaPedido = DateTime.UtcNow,
                    FechaEntrega = dto.FechaEntrega,
                    Estado = "pendiente",
                    TotalBs = totalPedido
                };

                _context.PedidosCliente.Add(nuevoPedido);
                await _context.SaveChangesAsync(); 

                // 3. Guardar el Detalle
                foreach (var det in dto.Detalles)
                {
                    var detalleEntidad = new DetallePedidoCliente
                    {
                        PedidoId = nuevoPedido.Id,
                        ProductoId = det.ProductoId,
                        Cantidad = det.Cantidad,
                        PrecioUnitario = det.PrecioUnitario,
                        SubtotalBs = det.Cantidad * det.PrecioUnitario
                    };
                    _context.DetallesPedidoCliente.Add(detalleEntidad);
                }

                await _context.SaveChangesAsync();
                return Ok(new { Mensaje = "Pedido registrado e insumos descontados con éxito." });
            }
            catch (Exception ex)
            {
                var errorReal = ex.InnerException != null ? ex.InnerException.Message : ex.Message;
                return StatusCode(500, $"Error interno al registrar el pedido: {errorReal}");
            }
        }

        // POST: api/pedidos/{id}/facturar (NUEVO: Endpoint para Mandar a Ventas)
        [HttpPost("{id}/facturar")]
        public async Task<IActionResult> FacturarPedido(int id)
        {
            try
            {
                var pedido = await _context.PedidosCliente.FindAsync(id);
                if (pedido == null) return NotFound("Pedido no encontrado.");

                if (pedido.Estado == "entregado") return BadRequest("Este pedido ya fue facturado y enviado a ventas.");

                // 1. Cambiamos el estado del pedido a entregado
                pedido.Estado = "entregado";

                // 2. Insertamos automáticamente el registro en la tabla de Ventas
                var nuevaVenta = new Venta
                {
                    PedidoId = pedido.Id,
                    ClienteId = pedido.ClienteId,
                    FechaVenta = DateTime.UtcNow,
                    SubtotalBs = pedido.TotalBs ?? 0,
                    DescuentoBs = 0,
                    EstadoCobro = "pendiente",
                    Notas = $"Facturación automática desde Pedido #{pedido.Id}"
                };

                _context.Ventas.Add(nuevaVenta);
                await _context.SaveChangesAsync();

                return Ok(new { Mensaje = "Pedido enviado a Ventas y Cobros exitosamente." });
            }
            catch (Exception ex)
            {
                var errorReal = ex.InnerException != null ? ex.InnerException.Message : ex.Message;
                return StatusCode(500, $"Error al procesar facturación: {errorReal}");
            }
        }
    }
}