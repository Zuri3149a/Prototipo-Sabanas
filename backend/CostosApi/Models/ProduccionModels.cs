using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CostosApi.Models
{
    [Table("productos_terminados")]
    public class ProductoTerminado
    {
        [Key, Column("id")] public int Id { get; set; }
        
        [Column("nombre")] public string Nombre { get; set; } = null!;
        
        [Column("categoria")] public string Categoria { get; set; } = null!;
        
        [Column("tiempo_produccion")] public int TiempoProduccion { get; set; }
        
        [Column("stock_actual")] public decimal StockActual { get; set; }
    }

    [Table("receta_producto")]
    public class RecetaProducto
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        [Column("producto_id")]
        public int ProductoId { get; set; }

        [Column("insumo_id")]
        public int InsumoId { get; set; }

        [Column("cantidad")]
        public decimal Cantidad { get; set; }

        [Column("margen_error")]
        public decimal MargenError { get; set; }
        
        [Column("notas")]
        public string? Notas { get; set; }

        // Relaciones (Navigation Properties)
        [ForeignKey("InsumoId")]
        public Insumo Insumo { get; set; } = null!;
    }

    [Table("movimientos_inventario")]
    public class MovimientoInventario
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        [Column("insumo_id")]
        public int InsumoId { get; set; }

        [Column("tipo")]
        public string Tipo { get; set; } = null!;

        [Column("cantidad")]
        public decimal Cantidad { get; set; }

        [Column("motivo")]
        public string? Motivo { get; set; }

        [Column("registrado_en")]
        public DateTime RegistradoEn { get; set; }
    }

    // 🔥 AQUÍ ESTÁ EL NUEVO CIF MENSUAL DESGLOSADO 🔥
    [Table("cif_mensual")]
    public class CifMensual
    {
        [Key, Column("id")] 
        public int Id { get; set; }

        [Column("mes")] 
        public DateTime Mes { get; set; }

        [Column("luz_bs")] public decimal LuzBs { get; set; }
        [Column("agua_bs")] public decimal AguaBs { get; set; }
        [Column("internet_bs")] public decimal InternetBs { get; set; }
        [Column("transp_compras_bs")] public decimal TranspComprasBs { get; set; }
        [Column("transp_entregas_bs")] public decimal TranspEntregasBs { get; set; }
        [Column("tiempo_perdido_bs")] public decimal TiempoPerdidoBs { get; set; }
        [Column("depreciacion_bs")] public decimal DepreciacionBs { get; set; }
        [Column("mantenimiento_bs")] public decimal MantenimientoBs { get; set; }
        [Column("arriendo_bs")] public decimal ArriendoBs { get; set; }
        [Column("otros_bs")] public decimal OtrosBs { get; set; }
        
        [Column("minutos_producidos")] 
        public int MinutosProducidos { get; set; }

        // Estas dos columnas son calculadas automáticamente por PostgreSQL
        [DatabaseGenerated(DatabaseGeneratedOption.Computed)]
        [Column("total_bs")] 
        public decimal? TotalBs { get; set; }

        [DatabaseGenerated(DatabaseGeneratedOption.Computed)]
        [Column("cif_por_minuto_bs")] 
        public decimal? CifPorMinutoBs { get; set; }
    }

    [Table("ordenes_produccion")]
    public class OrdenProduccion
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        [Column("numero")]
        public string Numero { get; set; } = null!;

        [Column("tipo_orden")]
        public string TipoOrden { get; set; } = null!;

        [Column("pedido_id")]
        public int? PedidoId { get; set; }

        [Column("estado")]
        public string Estado { get; set; } = null!;
        [Column("trabajador_id")]
        public int? TrabajadorId { get; set; }
    }

    [Table("detalle_orden_produccion")]
    public class DetalleOrdenProduccion
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        [Column("orden_id")]
        public int OrdenId { get; set; }

        [Column("producto_id")]
        public int ProductoId { get; set; }

        [Column("cantidad")]
        public int Cantidad { get; set; }

        [Column("costo_mp_bs")]
        public decimal CostoMpBs { get; set; }

        [Column("costo_mo_bs")]
        public decimal CostoMoBs { get; set; }

        [Column("costo_cif_bs")]
        public decimal CostoCifBs { get; set; }

        [Column("costo_total_bs")]
        public decimal CostoTotalBs { get; set; }
    }
}