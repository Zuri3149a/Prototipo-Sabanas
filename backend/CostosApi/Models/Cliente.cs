using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CostosApi.Models
{
    [Table("clientes")]
    public class Cliente
    {
        [Key, Column("id")] public int Id { get; set; }
        [Column("nombre")] public string Nombre { get; set; } = null!;
        [Column("telefono")] public string? Telefono { get; set; }
        [Column("direccion")] public string? Direccion { get; set; }
        [Column("nit_ci")] public string? NitCi { get; set; }
        [Column("creado_en")] public DateTime CreadoEn { get; set; } = DateTime.UtcNow;
    }
}