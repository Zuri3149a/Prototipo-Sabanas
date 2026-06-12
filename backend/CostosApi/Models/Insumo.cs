using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CostosApi.Models
{
    [Table("insumos")]
    public class Insumo
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        [Column("categoria_id")]
        public int CategoriaId { get; set; }

        [Column("proveedor_id")]
        public int? ProveedorId { get; set; }

        [Column("nombre")]
        public string Nombre { get; set; } = null!;

        [Column("descripcion")]
        public string? Descripcion { get; set; }

        [Column("precio_unitario")]
        public decimal PrecioUnitario { get; set; }

        [Column("stock_actual")]
        public decimal StockActual { get; set; }

        [Column("stock_minimo")]
        public decimal StockMinimo { get; set; }
        
        [Column("actualizado_en")]
        public DateTime ActualizadoEn { get; set; }

        [Column("creado_en")]
        public DateTime CreadoEn { get; set; }
        
        // ❌ ELIMINAMOS la propiedad Unidad porque no existe en esta tabla.
        // La Unidad la extraeremos haciendo un JOIN con la tabla CategoriaInsumo en el Controlador.
    }
}