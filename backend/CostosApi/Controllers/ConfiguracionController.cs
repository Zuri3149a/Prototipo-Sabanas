using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CostosApi.Data;
using CostosApi.Models;
using System;

namespace CostosApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ConfiguracionController : ControllerBase
    {
        private readonly AppDbContext _context;
        
        public static decimal MargenGananciaEstatico = 30.00m;

        public ConfiguracionController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/configuracion/parametros
        [HttpGet("parametros")]
        public async Task<IActionResult> GetParametros()
        {
            try
            {
                var hoy = DateTime.UtcNow;
                // 🛡️ CORRECCIÓN: Le decimos a PostgreSQL explícitamente que esto es UTC para que no colapse
                var inicioMes = new DateTime(hoy.Year, hoy.Month, 1, 0, 0, 0, DateTimeKind.Utc);

                var registro = await _context.CifMensual
                    .FirstOrDefaultAsync(c => c.Mes == inicioMes);

                if (registro == null)
                {
                    registro = new CifMensual
                    {
                        Mes = inicioMes,
                        LuzBs = 300,
                        AguaBs = 100,
                        InternetBs = 150,
                        TranspComprasBs = 500,
                        TranspEntregasBs = 400,
                        TiempoPerdidoBs = 0,
                        DepreciacionBs = 200,
                        MantenimientoBs = 100,
                        ArriendoBs = 1200,
                        OtrosBs = 0,
                        MinutosProducidos = 43200 
                    };
                    _context.CifMensual.Add(registro);
                    await _context.SaveChangesAsync();
                    
                    registro = await _context.CifMensual.FindAsync(registro.Id);
                }

                return Ok(new {
                    id = registro!.Id,
                    luz = registro.LuzBs,
                    agua = registro.AguaBs,
                    internet = registro.InternetBs,
                    transpCompras = registro.TranspComprasBs,
                    transpEntregas = registro.TranspEntregasBs,
                    tiempoPerdido = registro.TiempoPerdidoBs,
                    depreciacion = registro.DepreciacionBs,
                    mantenimiento = registro.MantenimientoBs,
                    arriendo = registro.ArriendoBs,
                    otros = registro.OtrosBs,
                    minutosProducidos = registro.MinutosProducidos,
                    cifPorMinuto = registro.CifPorMinutoBs ?? 0,
                    margen = MargenGananciaEstatico
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error al obtener parámetros del CIF: {ex.InnerException?.Message ?? ex.Message}");
            }
        }

        public class ActualizarParametrosDto
        {
            public int Id { get; set; }
            public decimal Luz { get; set; }
            public decimal Agua { get; set; }
            public decimal Internet { get; set; }
            public decimal TranspCompras { get; set; }
            public decimal TranspEntregas { get; set; }
            public decimal TiempoPerdido { get; set; }
            public decimal Depreciacion { get; set; }
            public decimal Mantenimiento { get; set; }
            public decimal Arriendo { get; set; }
            public decimal Otros { get; set; }
            public int MinutosProducidos { get; set; }
            public decimal Margen { get; set; }
        }

        // POST: api/configuracion/parametros
        [HttpPost("parametros")]
        public async Task<IActionResult> UpdateParametros([FromBody] ActualizarParametrosDto dto)
        {
            try
            {
                var registro = await _context.CifMensual.FindAsync(dto.Id);
                
                // Si el ID llega en 0 o no existe, devolvemos el 404 (este era tu segundo error)
                if (registro == null) return NotFound("Registro de CIF mensual no encontrado en la Base de Datos.");

                registro.LuzBs = dto.Luz;
                registro.AguaBs = dto.Agua;
                registro.InternetBs = dto.Internet;
                registro.TranspComprasBs = dto.TranspCompras;
                registro.TranspEntregasBs = dto.TranspEntregas;
                registro.TiempoPerdidoBs = dto.TiempoPerdido;
                registro.DepreciacionBs = dto.Depreciacion;
                registro.MantenimientoBs = dto.Mantenimiento;
                registro.ArriendoBs = dto.Arriendo;
                registro.OtrosBs = dto.Otros;
                registro.MinutosProducidos = dto.MinutosProducidos > 0 ? dto.MinutosProducidos : 1;

                MargenGananciaEstatico = dto.Margen;

                await _context.SaveChangesAsync();
                return Ok(new { Mensaje = "Base de datos CIF actualizada correctamente." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error al guardar parámetros del CIF: {ex.InnerException?.Message ?? ex.Message}");
            }
        }
    }
}