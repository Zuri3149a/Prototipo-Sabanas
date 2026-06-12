using Microsoft.EntityFrameworkCore;
using CostosApi.Models;

namespace CostosApi.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        // --- MÓDULO INVENTARIO Y COMPRAS ---
        public DbSet<CategoriaInsumo> CategoriasInsumo { get; set; }
        public DbSet<Proveedor> Proveedores { get; set; }
        public DbSet<Insumo> Insumos { get; set; }
        public DbSet<MovimientoInventario> MovimientosInventario { get; set; }

        // --- MÓDULO PRODUCCIÓN ---
        public DbSet<Trabajador> Trabajadores { get; set; }
        public DbSet<ProductoTerminado> ProductosTerminados { get; set; }
        public DbSet<RecetaProducto> RecetaProductos { get; set; }
        public DbSet<CifMensual> CifMensual { get; set; }
        public DbSet<OrdenProduccion> OrdenesProduccion { get; set; }
        public DbSet<DetalleOrdenProduccion> DetalleOrdenProduccion { get; set; }   
        // --- MÓDULO VENTAS Y COBROS ---
        public DbSet<Cliente> Clientes { get; set; }
        public DbSet<PedidoCliente> PedidosCliente { get; set; }
        public DbSet<DetallePedidoCliente> DetallesPedidoCliente { get; set; }
        public DbSet<Venta> Ventas { get; set; }
        public DbSet<Cobro> Cobros { get; set; }
    

        // --- MÓDULO GASTOS Y CONTABILIDAD ---
        public DbSet<CategoriaGasto> CategoriasGasto { get; set; }
        public DbSet<GastoOperativo> GastosOperativos { get; set; }
        public DbSet<CuotaRts> CuotasRts { get; set; }
        public DbSet<CategoriaInsumo> CategoriaInsumo { get; set; }
        public DbSet<CategoriaProducto> CategoriasProducto { get; set; }
    
        public DbSet<Cliente> Cliente { get; set; }
        public DbSet<Trabajador> Trabajadore { get; set; }

        
    }

    
}