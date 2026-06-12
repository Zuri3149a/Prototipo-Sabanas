using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CostosApi.Models
{
    [Table("trabajadores")]
    public class Trabajador
    {
        [Key, Column("id")] public int Id { get; set; }
        [Column("nombre")] public string Nombre { get; set; } = null!;
        [Column("rol")] public string? Rol { get; set; }
        [Column("salario_mensual")] public decimal SalarioMensual { get; set; }
        [Column("horas_dia")] public decimal HorasDia { get; set; } = 8;
        [Column("activo")] public bool Activo { get; set; } = true;
        [Column("creado_en")] public DateTime CreadoEn { get; set; } = DateTime.UtcNow;
    }
}