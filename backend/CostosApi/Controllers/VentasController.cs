using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CostosApi.Data;
using CostosApi.Models;

namespace CostosApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class VentasController : ControllerBase
    {
        private readonly AppDbContext _context;

        public VentasController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/ventas
        [HttpGet]
        public async Task<IActionResult> GetVentas()
        {
            try
            {
                var listaVentas = await _context.Ventas
                    .Join(_context.Clientes, v => v.ClienteId, c => c.Id, (v, c) => new { v, c })
                    .Select(m => new {
                        m.v.Id,
                        m.v.PedidoId,
                        ClienteNombre = m.c.Nombre,
                        m.v.FechaVenta,
                        m.v.SubtotalBs,
                        m.v.DescuentoBs,
                        m.v.TotalBs, // Calculado por PostgreSQL
                        m.v.EstadoCobro,
                        m.v.Notas
                    })
                    .OrderByDescending(v => v.Id)
                    .ToListAsync();

                return Ok(listaVentas);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error al obtener ventas: {ex.Message}");
            }
        }
        [HttpGet("resumen-financiero")]
        public async Task<IActionResult> GetResumenFinanciero()
        {
            // Ingresos: Suma de todas las ventas que NO estén pendientes
            var ingresosTotales = await _context.Ventas
                .Where(v => v.EstadoCobro != "pendiente")
                .SumAsync(v => (decimal?)v.TotalBs) ?? 0;

            // ⚠️ TEMPORAL: Lo dejamos en 0 hasta revisar tu archivo OrdenProduccion.cs
            var costoProduccion = 0m;

            return Ok(new {
                ingresos = ingresosTotales,
                costos = costoProduccion
            });
        }

        public class VentaDirectaDetalleDto
        {
            public int ProductoId { get; set; }
            public int Cantidad { get; set; }
            public decimal PrecioUnitario { get; set; }
        }

        public class CrearVentaDirectaDto
        {
            public int ClienteId { get; set; }
            public decimal DescuentoBs { get; set; }
            public List<VentaDirectaDetalleDto> Detalles { get; set; } = new();
        }

        // POST: api/ventas/directa (NUEVO: Venta de Mostrador descontando stock)
        [HttpPost("directa")]
        public async Task<IActionResult> CrearVentaDirecta([FromBody] CrearVentaDirectaDto dto)
        {
            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                decimal subtotalVenta = 0;

                // 1. Verificar y Descontar Stock de Productos Terminados
                foreach (var det in dto.Detalles)
                {
                    var producto = await _context.ProductosTerminados.FindAsync(det.ProductoId);
                    if (producto == null) return NotFound($"Producto no encontrado.");

                    if (producto.StockActual < det.Cantidad)
                    {
                        return BadRequest($"Stock insuficiente para {producto.Nombre}. Solo tienes {producto.StockActual} uds en almacén.");
                    }

                    // Descontamos la sábana del almacén
                    producto.StockActual -= det.Cantidad;
                    subtotalVenta += (det.Cantidad * det.PrecioUnitario);
                }

                // 2. Crear un Pedido técnico (Ya entregado) para guardar los ítems
                var pedidoDirecto = new PedidoCliente
                {
                    ClienteId = dto.ClienteId,
                    FechaPedido = DateTime.UtcNow,
                    FechaEntrega = DateTime.UtcNow,
                    Estado = "entregado", // Se entrega en el acto
                    TotalBs = subtotalVenta
                };
                _context.PedidosCliente.Add(pedidoDirecto);
                await _context.SaveChangesAsync();

                // 3. Guardar el detalle de qué se vendió
                foreach (var det in dto.Detalles)
                {
                    _context.DetallesPedidoCliente.Add(new DetallePedidoCliente
                    {
                        PedidoId = pedidoDirecto.Id,
                        ProductoId = det.ProductoId,
                        Cantidad = det.Cantidad,
                        PrecioUnitario = det.PrecioUnitario,
                        SubtotalBs = det.Cantidad * det.PrecioUnitario
                    });
                }
                await _context.SaveChangesAsync();

                // 4. Crear la Factura/Registro de Venta
                var nuevaVenta = new Venta
                {
                    PedidoId = pedidoDirecto.Id,
                    ClienteId = dto.ClienteId,
                    FechaVenta = DateTime.UtcNow,
                    SubtotalBs = subtotalVenta,
                    DescuentoBs = dto.DescuentoBs,
                    EstadoCobro = "pendiente",
                    Notas = "Venta Directa (Mostrador)"
                };
                _context.Ventas.Add(nuevaVenta);
                await _context.SaveChangesAsync();

                await transaction.CommitAsync();
                return Ok(new { Mensaje = "Venta directa registrada y stock descontado exitosamente." });
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return StatusCode(500, $"Error interno: {ex.InnerException?.Message ?? ex.Message}");
            }
        }

        public class RegistrarCobroRequest
        {
            public int VentaId { get; set; }
            public decimal MontoBs { get; set; }
            public string FormaPago { get; set; } = null!; 
            public string? Referencia { get; set; } 
            public string? Notas { get; set; }
        }

        // POST: api/ventas/cobrar
        [HttpPost("cobrar")]
        public async Task<IActionResult> RegistrarCobro([FromBody] RegistrarCobroRequest request)
        {
            if (request.MontoBs <= 0) return BadRequest("El monto a cobrar debe ser mayor a 0 Bs.");

            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                var venta = await _context.Ventas.FindAsync(request.VentaId);
                if (venta == null) return NotFound("La venta especificada no existe.");

                var nuevoCobro = new Cobro
                {
                    VentaId = request.VentaId,
                    Fecha = DateTime.UtcNow,
                    MontoBs = request.MontoBs,
                    FormaPago = request.FormaPago,
                    Referencia = request.Referencia,
                    Notas = request.Notas
                };
                _context.Cobros.Add(nuevoCobro);
                await _context.SaveChangesAsync();

                var totalAbonado = await _context.Cobros.Where(c => c.VentaId == request.VentaId).SumAsync(c => c.MontoBs);

                // La DB genera el TotalBs sumando subtotal y restando descuento. Usamos esa lógica.
                decimal totalEsperado = venta.SubtotalBs - venta.DescuentoBs;

                if (totalAbonado >= totalEsperado) venta.EstadoCobro = "cobrado_total";
                else if (totalAbonado > 0) venta.EstadoCobro = "cobrado_parcial";

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                return Ok(new { Mensaje = "Cobro registrado correctamente." });
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return StatusCode(500, $"Error interno al registrar el cobro: {ex.InnerException?.Message ?? ex.Message}");
            }
        }
    }
}