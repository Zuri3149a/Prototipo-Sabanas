using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CostosApi.Data;
using CostosApi.Models;

namespace CostosApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class TrabajadoresController : ControllerBase
    {
        private readonly AppDbContext _context;
        public TrabajadoresController(AppDbContext context) { _context = context; }

        [HttpGet]
        public async Task<IActionResult> GetTrabajadores() => Ok(await _context.Trabajadores.OrderBy(t => t.Id).ToListAsync());

        // ⚡ LA MAGIA MATEMÁTICA: Calcula el costo por minuto real
        [HttpGet("costo-mo-minuto")]
        public async Task<IActionResult> GetCostoManoObra()
        {
            var activos = await _context.Trabajadores.Where(t => t.Activo).ToListAsync();
            if (!activos.Any()) return Ok(new { costoPorMinuto = 0.26m }); // Fallback por defecto

            decimal totalSalarios = activos.Sum(t => t.SalarioMensual);
            // Fórmula: Horas al día * 22 días laborables al mes * 60 minutos
            decimal totalMinutosMes = activos.Sum(t => t.HorasDia * 22 * 60); 

            decimal costoMinuto = totalMinutosMes > 0 ? (totalSalarios / totalMinutosMes) : 0;
            return Ok(new { costoPorMinuto = Math.Round(costoMinuto, 4) });
        }

        [HttpPost]
        public async Task<IActionResult> CrearTrabajador([FromBody] Trabajador dto)
        {
            _context.Trabajadores.Add(dto);
            await _context.SaveChangesAsync();
            return Ok(dto);
        }

        // NUEVO: Editar / Cambiar estado Activo
        [HttpPut("{id}")]
        public async Task<IActionResult> EditarTrabajador(int id, [FromBody] Trabajador dto)
        {
            var trabajador = await _context.Trabajadores.FindAsync(id);
            if (trabajador == null) return NotFound();
            
            trabajador.Nombre = dto.Nombre;
            trabajador.Rol = dto.Rol;
            trabajador.SalarioMensual = dto.SalarioMensual;
            trabajador.HorasDia = dto.HorasDia;
            trabajador.Activo = dto.Activo;

            await _context.SaveChangesAsync();
            return Ok(trabajador);
        }

        // NUEVO: Eliminar
        [HttpDelete("{id}")]
        public async Task<IActionResult> EliminarTrabajador(int id)
        {
            var trabajador = await _context.Trabajadores.FindAsync(id);
            if(trabajador == null) return NotFound();
            
            _context.Trabajadores.Remove(trabajador);
            await _context.SaveChangesAsync();
            return Ok(new { Mensaje = "Trabajador eliminado" });
        }
    }
}