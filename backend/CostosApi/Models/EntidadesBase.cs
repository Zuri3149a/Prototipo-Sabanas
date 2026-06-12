using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CostosApi.Models
{
    // ==========================================
    // MÓDULO INVENTARIO Y COMPRAS
    // ==========================================
    // [Table("categorias_insumo")]
    // public class CategoriaInsumo
    // {
    //     [Key, Column("id")] public int Id { get; set; }
    //     [Column("nombre")] public string Nombre { get; set; } = null!;
    //     [Column("unidad")] public string Unidad { get; set; } = null!;
    // }

    [Table("proveedores")]
    public class Proveedor
    {
        [Key, Column("id")] public int Id { get; set; }
        [Column("nombre")] public string Nombre { get; set; } = null!;
        [Column("ubicacion")] public string? Ubicacion { get; set; }
        [Column("telefono")] public string? Telefono { get; set; }
        [Column("condicion_pago")] public string CondicionPago { get; set; } = "Al contado";
        [Column("activo")] public bool Activo { get; set; } = true;
    }

    // ==========================================
    // MÓDULO RRHH
    // ==========================================
    // [Table("trabajadores")]
    // public class Trabajador
    // {
    //     [Key, Column("id")] public int Id { get; set; }
    //     [Column("nombre")] public string Nombre { get; set; } = null!;
    //     [Column("rol")] public string? Rol { get; set; }
    //     [Column("salario_mensual")] public decimal SalarioMensual { get; set; }
    //     [Column("horas_dia")] public decimal HorasDia { get; set; } = 8;
    //     [Column("activo")] public bool Activo { get; set; } = true;
    // }

    // ==========================================
    // MÓDULO VENTAS Y CLIENTES
    // ==========================================
    // [Table("clientes")]
    // public class Cliente
    // {
    //     [Key, Column("id")] public int Id { get; set; }
    //     [Column("nombre")] public string Nombre { get; set; } = null!;
    //     [Column("telefono")] public string? Telefono { get; set; }
    //     [Column("direccion")] public string? Direccion { get; set; }
    //     [Column("nit_ci")] public string? NitCi { get; set; }
    // }

    [Table("pedidos_cliente")]
    public class PedidoCliente
    {
        [Key, Column("id")] public int Id { get; set; }
        [Column("cliente_id")] public int ClienteId { get; set; }
        [Column("fecha_pedido")] public DateTime FechaPedido { get; set; }
        [Column("fecha_entrega")] public DateTime? FechaEntrega { get; set; }
        [Column("estado")] public string Estado { get; set; } = "pendiente";
        [Column("notas")] public string? Notas { get; set; }
        [Column("total_bs")] public decimal? TotalBs { get; set; }
        [Column("trabajador_id")] public int? TrabajadorId { get; set; }
    }

    [Table("detalle_pedido_cliente")]
    public class DetallePedidoCliente
    {
        [Key, Column("id")] public int Id { get; set; }
        [Column("pedido_id")] public int PedidoId { get; set; }
        [Column("producto_id")] public int ProductoId { get; set; }
        [Column("cantidad")] public int Cantidad { get; set; }
        [Column("precio_unitario")] public decimal? PrecioUnitario { get; set; }
        [Column("subtotal_bs")] public decimal? SubtotalBs { get; set; }
    }

    [Table("ventas")]
    public class Venta
    {
        [Key, Column("id")] public int Id { get; set; }
        [Column("pedido_id")] public int? PedidoId { get; set; }
        [Column("cliente_id")] public int ClienteId { get; set; }
        [Column("fecha_venta")] public DateTime FechaVenta { get; set; }
        [Column("subtotal_bs")] public decimal SubtotalBs { get; set; }
        [Column("descuento_bs")] public decimal DescuentoBs { get; set; }
        
        // AGREGAMOS ESTA LÍNEA PARA EVITAR EL ERROR 428C9
        [DatabaseGenerated(DatabaseGeneratedOption.Computed)]
        [Column("total_bs")] 
        public decimal? TotalBs { get; set; }
        
        [Column("estado_cobro")] public string EstadoCobro { get; set; } = "pendiente";
        [Column("notas")] public string? Notas { get; set; }
    }

    [Table("cobros")]
    public class Cobro
    {
        [Key, Column("id")] public int Id { get; set; }
        [Column("venta_id")] public int VentaId { get; set; }
        [Column("fecha")] public DateTime Fecha { get; set; }
        [Column("monto_bs")] public decimal MontoBs { get; set; }
        [Column("forma_pago")] public string FormaPago { get; set; } = null!;
        [Column("referencia")] public string? Referencia { get; set; }
        [Column("notas")] public string? Notas { get; set; }
    }

    // ==========================================
    // MÓDULO GASTOS E IMPUESTOS
    // ==========================================
    [Table("categorias_gasto")]
    public class CategoriaGasto
    {
        [Key, Column("id")] public int Id { get; set; }
        [Column("nombre")] public string Nombre { get; set; } = null!;
    }

    [Table("gastos_operativos")]
    public class GastoOperativo
    {
        [Key, Column("id")] public int Id { get; set; }
        [Column("categoria_id")] public int CategoriaId { get; set; }
        [Column("fecha")] public DateTime Fecha { get; set; }
        [Column("descripcion")] public string? Descripcion { get; set; }
        [Column("monto_bs")] public decimal MontoBs { get; set; }
        [Column("comprobante")] public string? Comprobante { get; set; }
    }

    [Table("cuotas_rts")]
    public class CuotaRts
    {
        [Key, Column("id")] public int Id { get; set; }
        [Column("bimestre")] public string Bimestre { get; set; } = null!;
        [Column("mes_inicio")] public DateTime MesInicio { get; set; }
        [Column("mes_fin")] public DateTime MesFin { get; set; }
        [Column("ventas_acumuladas_bs")] public decimal VentasAcumuladasBs { get; set; }
        [Column("categoria_rts")] public string? CategoriaRts { get; set; }
        [Column("cuota_bs")] public decimal? CuotaBs { get; set; }
        [Column("estado")] public string Estado { get; set; } = "pendiente";
    }
}