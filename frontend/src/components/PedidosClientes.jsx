import React, { useState, useEffect } from 'react';
import { notificar } from '../utils/notificaciones'; 

export default function PedidosClientes() {
  const [pedidos, setPedidos] = useState([]);
  const [productosBD, setProductosBD] = useState([]);
  const [insumosBD, setInsumosBD] = useState([]);
  const [trabajadoresBD, setTrabajadoresBD] = useState([]); 
  const [clientesBD, setClientesBD] = useState([]); // 👈 1. Nuevo estado real para Clientes
  const [loading, setLoading] = useState(true);

  const [parametros, setParametros] = useState({ cifPorMinuto: 0, margen: 30 });

  // Estados para el formulario
  const [clienteId, setClienteId] = useState('');
  const [trabajadorId, setTrabajadorId] = useState(''); 
  const [productoId, setProductoId] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [precioUnitario, setPrecioUnitario] = useState('');
  const [fechaEntrega, setFechaEntrega] = useState('');

  // ❌ ELIMINADO: clientesDemo

  useEffect(() => { cargarDatosBase(); }, []);

  const cargarDatosBase = async () => {
    setLoading(true);
    try {
      // 👈 2. Agregamos el fetch para traer los clientes de la base de datos
      const [pedidosRes, productosRes, insumosRes, paramRes, trabRes, clientesRes] = await Promise.all([
        fetch('http://localhost:8080/api/pedidos', { cache: 'no-store' }).catch(() => null),
        fetch('http://localhost:8080/api/productos/recetas', { cache: 'no-store' }),
        fetch('http://localhost:8080/api/insumos', { cache: 'no-store' }),
        fetch('http://localhost:8080/api/configuracion/parametros', { cache: 'no-store' }).catch(() => null),
        fetch('http://localhost:8080/api/trabajadores', { cache: 'no-store' }).catch(() => null),
        fetch('http://localhost:8080/api/clientes', { cache: 'no-store' }).catch(() => null) 
      ]);

      if (productosRes.ok && insumosRes.ok) {
        setProductosBD(await productosRes.json());
        setInsumosBD(await insumosRes.json());
      }
      if (paramRes && paramRes.ok) setParametros(await paramRes.json());
      if (trabRes && trabRes.ok) setTrabajadoresBD(await trabRes.json()); 
      if (clientesRes && clientesRes.ok) setClientesBD(await clientesRes.json()); // 👈 3. Guardamos los clientes
      
      if (pedidosRes && pedidosRes.ok) {
        setPedidos(await pedidosRes.json());
      } else {
        setPedidos([]); 
      }
    } catch (err) {
      console.error(err);
      notificar.error("Error al sincronizar con el servidor."); 
    } finally {
      setLoading(false);
    }
  };

  const handleProductoChange = (e) => {
    const idSeleccionado = e.target.value;
    setProductoId(idSeleccionado);

    if (!idSeleccionado) return setPrecioUnitario('');

    const producto = productosBD.find(p => p.id === parseInt(idSeleccionado));
    if (producto) {
      let costoMP = 0;
      producto.receta.forEach(item => {
        const insumo = insumosBD.find(i => i.id === item.insumoId);
        costoMP += item.cantidad * (1 + (item.margenError / 100)) * (insumo ? insumo.precioUnitario : 0);
      });

      const costoMO = producto.tiempoProduccion * 0.26; 
      const costoCifProducto = producto.tiempoProduccion * parametros.cifPorMinuto;
      const costoTotal = costoMP + costoMO + costoCifProducto;

      const montoUtilidad = costoTotal * (parametros.margen / 100); 
      const precioSugerido = (costoTotal + montoUtilidad) * 1.13; 

      setPrecioUnitario(precioSugerido.toFixed(2));
    }
  };

  const handleCrearPedido = async (e) => {
    e.preventDefault();
    const payload = {
      clienteId: parseInt(clienteId),
      trabajadorId: trabajadorId ? parseInt(trabajadorId) : null,
      fechaEntrega: fechaEntrega ? new Date(fechaEntrega).toISOString() : null,
      detalles: [{
        productoId: parseInt(productoId),
        cantidad: parseInt(cantidad),
        precioUnitario: parseFloat(precioUnitario)
      }]
    };

    try {
      const response = await fetch('http://localhost:8080/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        notificar.exito("¡Pedido registrado en la cola!"); 
        setClienteId(''); setProductoId(''); setCantidad(1); setPrecioUnitario(''); setFechaEntrega(''); setTrabajadorId('');
        cargarDatosBase();
      } else {
        notificar.error("Error al registrar el pedido."); 
      }
    } catch (err) { console.error(err); }
  };

  const handleFacturarPedido = (pedidoId) => {
    notificar.confirmacion("¿Confirmas que el pedido está listo para enviarse a Ventas/Cobros?", async () => {
      try {
        const response = await fetch(`http://localhost:8080/api/pedidos/${pedidoId}/facturar`, { method: 'POST' });
        if (response.ok) {
          notificar.exito("¡Pedido despachado a Ventas!"); 
          cargarDatosBase();
        } else {
          notificar.error("No se pudo mandar a ventas.");
        }
      } catch (err) { console.error(err); }
    });
  };

  const totalCalculado = (cantidad && precioUnitario) ? (cantidad * parseFloat(precioUnitario)).toFixed(2) : '0.00';

  if (loading) return <div className="p-6 text-gray-500 font-bold">Sincronizando precios con el Dashboard...</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Formulario */}
      <div className="col-span-1 bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-fit">
        <h3 className="text-xl font-bold text-gray-800 mb-4">➕ Nuevo Pedido</h3>
        <form onSubmit={handleCrearPedido} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Cliente</label>
            <select required value={clienteId} onChange={(e) => setClienteId(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50">
              <option value="">Seleccionar cliente...</option>
              {/* 👈 4. Iteramos sobre los clientes de la Base de Datos */}
              {clientesBD.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-purple-700 mb-1">Responsable (Vendedor)</label>
            <select value={trabajadorId} onChange={(e) => setTrabajadorId(e.target.value)} className="w-full border rounded-lg p-2.5 bg-purple-50 outline-none focus:ring-2 focus:ring-purple-400 font-semibold text-gray-700">
              <option value="">-- Sin asignar --</option>
              {trabajadoresBD.filter(t => t.activo).map(t => (
                <option key={t.id} value={t.id}>👤 {t.nombre} ({t.rol})</option>
              ))}
            </select>
          </div>

          <div className="border-t pt-4 mt-2">
            <label className="block text-xs font-bold text-gray-700 mb-1">Producto</label>
            <select required value={productoId} onChange={handleProductoChange} className="w-full border rounded-lg p-2.5 bg-gray-50 mb-4">
              <option value="">-- Catálogo de BD --</option>
              {productosBD.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Cantidad</label>
                <input type="number" min="1" required value={cantidad} onChange={(e) => setCantidad(e.target.value)} className="w-full border rounded-lg p-2.5 font-bold" />
              </div>
              <div>
                <label className="block text-xs font-bold text-blue-600 uppercase mb-1">Precio Unit. (Bs)</label>
                <input type="number" step="0.01" required value={precioUnitario} onChange={(e) => setPrecioUnitario(e.target.value)} className="w-full border-2 border-blue-200 bg-blue-50 rounded-lg p-2.5 font-black text-blue-800" />
              </div>
            </div>
            <div className="mt-3 text-right">
              <span className="text-sm text-gray-500">Total: </span>
              <span className="text-lg font-black text-green-600">Bs. {totalCalculado}</span>
            </div>
          </div>

          <div className="border-t pt-4">
            <label className="block text-xs font-bold text-gray-700 mb-1">Fecha de Entrega</label>
            <input type="date" required value={fechaEntrega} onChange={(e) => setFechaEntrega(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50" />
          </div>

          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 transition-colors text-white py-3 rounded-lg font-bold shadow-md">
            Registrar Pedido
          </button>
        </form>
      </div>

      {/* Tabla Cola de Pedidos */}
      <div className="col-span-1 lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">🛒 Cola de Pedidos</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wider border-b-2">
                <th className="p-4 font-bold">N°</th>
                <th className="p-4 font-bold">Cliente</th>
                <th className="p-4 font-bold">Responsable</th>
                <th className="p-4 font-bold text-center">Cant.</th>
                <th className="p-4 font-bold text-center">Estado</th>
                <th className="p-4 font-bold text-right">Total</th>
                <th className="p-4 font-bold text-center">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {pedidos.map((p) => {
                const responsable = trabajadoresBD.find(t => t.id === p.trabajadorId);
                // Si la API no trae el nombre del cliente, lo buscamos en el estado local
                const clienteData = clientesBD.find(c => c.id === p.clienteId);
                const nombreClienteAMostrar = p.clienteNombre || (clienteData ? clienteData.nombre : 'Desconocido');
                
                return (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="p-4 font-bold text-blue-600">#{p.id}</td>
                    <td className="p-4 font-semibold text-gray-800 text-sm">{nombreClienteAMostrar}</td>
                    
                    <td className="p-4">
                      {responsable ? (
                        <span className="text-xs font-bold bg-purple-100 text-purple-700 px-2 py-1 rounded-full whitespace-nowrap">
                          👤 {responsable.nombre.split(' ')[0]}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400 italic">No asignado</span>
                      )}
                    </td>

                    <td className="p-4 font-black text-gray-700 text-center">{p.cantidad}</td>
                    
                    <td className="p-4 text-center">
                      {p.estado === 'pendiente' && <span className="bg-orange-100 text-orange-800 px-3 py-1 rounded-md text-xs font-bold">Pendiente</span>}
                      {p.estado === 'entregado' && <span className="bg-green-100 text-green-800 px-3 py-1 rounded-md text-xs font-bold">Entregado</span>}
                    </td>
                    
                    <td className="p-4 font-black text-gray-800 text-right whitespace-nowrap">Bs. {p.totalBs?.toFixed(2)}</td>
                    
                    <td className="p-4 text-center">
                      {p.estado !== 'entregado' ? (
                        <button onClick={() => handleFacturarPedido(p.id)} className="bg-blue-100 text-blue-700 px-3 py-1.5 rounded font-bold text-xs hover:bg-blue-200 transition-colors whitespace-nowrap">
                          Mandar a Ventas ↗
                        </button>
                      ) : (
                        <span className="text-green-600 text-xs font-bold">✓ Facturado</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {pedidos.length === 0 && (
                <tr><td colSpan="7" className="p-6 text-center text-gray-400 font-bold">No hay pedidos en la cola.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}