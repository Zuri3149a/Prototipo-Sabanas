using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CostosApi.Models
{
    [Table("categorias_insumo")]
    public class CategoriaInsumo
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        [Column("nombre")]
        public string Nombre { get; set; } = null!;

        [Column("unidad")]
        public string Unidad { get; set; } = null!;
    }
}