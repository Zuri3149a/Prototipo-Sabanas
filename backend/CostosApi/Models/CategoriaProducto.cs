using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CostosApi.Models
{
    [Table("categorias_producto")]
    public class CategoriaProducto
    {
        [Key, Column("id")]
        public int Id { get; set; }

        [Column("nombre")]
        public string Nombre { get; set; } = null!;
    }
}