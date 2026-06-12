import React, { useState, useEffect } from 'react';
import { notificar } from '../utils/notificaciones'; 

export default function VentasCobros() {
  const [ventas, setVentas] = useState([]);
  const [productosBD, setProductosBD] = useState([]);
  const [insumosBD, setInsumosBD] = useState([]);
  const [clientesBD, setClientesBD] = useState([]); 
  const [loading, setLoading] = useState(true);

  const [parametros, setParametros] = useState({ cifPorMinuto: 0, margen: 30 });
  const [costoMO, setCostoMO] = useState(0.26); 

  const [clienteId, setClienteId] = useState(''); 
  const [productoId, setProductoId] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [precioUnitario, setPrecioUnitario] = useState('');
  const [descuento, setDescuento] = useState(0);

  const [cobrandoId, setCobrandoId] = useState(null);
  const [montoCobro, setMontoCobro] = useState('');
  const [formaPago, setFormaPago] = useState('QR');

  // Estados para Modal de Nuevo Cliente
  const [mostrarModalCliente, setMostrarModalCliente] = useState(false);
  const [nuevoCliente, setNuevoCliente] = useState({ nombre: '', telefono: '', nitCi: '' });

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [ventasRes, productosRes, insumosRes, paramRes, clientesRes, moRes] = await Promise.all([
        fetch('http://localhost:8080/api/ventas', { cache: 'no-store' }).catch(() => null),
        fetch('http://localhost:8080/api/productos/recetas', { cache: 'no-store' }),
        fetch('http://localhost:8080/api/insumos', { cache: 'no-store' }),
        fetch('http://localhost:8080/api/configuracion/parametros', { cache: 'no-store' }).catch(() => null),
        fetch('http://localhost:8080/api/clientes', { cache: 'no-store' }), 
        fetch('http://localhost:8080/api/trabajadores/costo-mo-minuto', { cache: 'no-store' }) 
      ]);

      if (ventasRes && ventasRes.ok) setVentas(await ventasRes.json());
      if (productosRes.ok) setProductosBD(await productosRes.json());
      if (insumosRes.ok) setInsumosBD(await insumosRes.json());
      if (paramRes && paramRes.ok) setParametros(await paramRes.json());
      if (clientesRes.ok) setClientesBD(await clientesRes.json());
      
      if (moRes && moRes.ok) {
        const dataMO = await moRes.json();
        setCostoMO(dataMO.costoPorMinuto);
      }
    } catch (err) { 
      notificar.error("Error al sincronizar datos."); 
    }
    finally { setLoading(false); }
  };

  useEffect(() => { cargarDatos(); }, []);

  // --- REGISTRAR NUEVO CLIENTE ---
  const handleCrearCliente = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:8080/api/clientes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nuevoCliente)
      });
      if (res.ok) {
        notificar.exito("Cliente registrado.");
        setMostrarModalCliente(false);
        setNuevoCliente({ nombre: '', telefono: '', nitCi: '' });
        cargarDatos();
      } else {
        notificar.error("Error al crear cliente.");
      }
    } catch (err) { console.error(err); }
  };

  // --- AUTO-COTIZADOR SINCRONIZADO EN TIEMPO REAL ---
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

      const costoObra = producto.tiempoProduccion * costoMO; 
      const costoCifProducto = producto.tiempoProduccion * parametros.cifPorMinuto;
      const costoTotal = costoMP + costoObra + costoCifProducto;

      const utilidad = costoTotal * (parametros.margen / 100); 
      setPrecioUnitario(((costoTotal + utilidad) * 1.13).toFixed(2));
    }
  };

  const productoSeleccionado = productosBD.find(p => p.id === parseInt(productoId));
  const stockSuficiente = productoSeleccionado ? productoSeleccionado.stockActual >= cantidad : false;

  const handleVentaDirecta = async (e) => {
    e.preventDefault();
    if (!stockSuficiente) return notificar.advertencia("No hay suficiente stock en almacén para esta venta.");
    if (!clienteId) return notificar.advertencia("Selecciona un cliente.");

    const payload = {
      clienteId: parseInt(clienteId),
      descuentoBs: parseFloat(descuento) || 0,
      detalles: [{ productoId: parseInt(productoId), cantidad: parseInt(cantidad), precioUnitario: parseFloat(precioUnitario) }]
    };

    try {
      const res = await fetch('http://localhost:8080/api/ventas/directa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        notificar.exito("¡Venta registrada con éxito!");
        setProductoId(''); setCantidad(1); setPrecioUnitario(''); setDescuento(0); setClienteId('');
        cargarDatos();
      } else notificar.error(await res.text());
    } catch (err) { notificar.error("Error al registrar la venta."); }
  };

  // ⚡ NUEVO: Función para inyectar el total automáticamente al cobrar
  const iniciarCobro = (venta) => {
    setCobrandoId(venta.id);
    setMontoCobro(venta.totalBs);
  };

  const handleCobrar = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:8080/api/ventas/cobrar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ventaId: cobrandoId, montoBs: parseFloat(montoCobro), formaPago: formaPago })
      });
      if (res.ok) {
        notificar.exito("¡Pago registrado en caja!");
        setCobrandoId(null); setMontoCobro('');
        cargarDatos();
      } else notificar.error(await res.text());
    } catch (err) { notificar.error("Error al procesar el pago."); }
  };

  const totalCalculado = (cantidad && precioUnitario) ? (cantidad * parseFloat(precioUnitario)) - descuento : 0;

  if (loading) return <div className="p-6 text-gray-500 font-bold">Sincronizando caja...</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative">
      
      {/* MODAL NUEVO CLIENTE */}
      {mostrarModalCliente && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl shadow-2xl w-96">
            <h3 className="text-xl font-bold mb-4">👤 Registrar Cliente</h3>
            <form onSubmit={handleCrearCliente} className="space-y-3">
              <div><label className="text-xs font-bold">Nombre / Razón Social</label>
              <input type="text" required value={nuevoCliente.nombre} onChange={e => setNuevoCliente({...nuevoCliente, nombre: e.target.value})} className="w-full border p-2 rounded" /></div>
              <div><label className="text-xs font-bold">NIT / CI (Opcional)</label>
              <input type="text" value={nuevoCliente.nitCi} onChange={e => setNuevoCliente({...nuevoCliente, nitCi: e.target.value})} className="w-full border p-2 rounded" /></div>
              <div><label className="text-xs font-bold">Teléfono (Opcional)</label>
              <input type="text" value={nuevoCliente.telefono} onChange={e => setNuevoCliente({...nuevoCliente, telefono: e.target.value})} className="w-full border p-2 rounded" /></div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setMostrarModalCliente(false)} className="bg-gray-200 px-4 py-2 rounded font-bold hover:bg-gray-300 transition-colors">Cancelar</button>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded font-bold hover:bg-blue-700 transition-colors">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POS Panel */}
      <div className="col-span-1 bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-fit">
        <h3 className="text-xl font-bold text-gray-800 mb-4">🛍️ Venta Directa</h3>
        <form onSubmit={handleVentaDirecta} className="space-y-4">
          <div>
            <div className="flex justify-between items-end mb-1">
              <label className="block text-xs font-bold text-gray-700">Cliente</label>
              <button type="button" onClick={() => setMostrarModalCliente(true)} className="text-xs font-bold text-blue-600 hover:underline">+ Nuevo</button>
            </div>
            <select required value={clienteId} onChange={(e) => setClienteId(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50">
              <option value="">Seleccione o cree uno...</option>
              {clientesBD.map(c => <option key={c.id} value={c.id}>{c.nombre} {c.nitCi ? `(NIT: ${c.nitCi})` : ''}</option>)}
            </select>
          </div>

          <div className="border-t pt-4">
            <label className="block text-xs font-bold text-gray-700 mb-1">Producto Terminado</label>
            <select required value={productoId} onChange={handleProductoChange} className="w-full border rounded-lg p-2.5 bg-gray-50 mb-2">
              <option value="">Selecciona qué vas a vender...</option>
              {productosBD.map(p => <option key={p.id} value={p.id} disabled={p.stockActual === 0}>{p.nombre} (Stock: {p.stockActual} uds)</option>)}
            </select>

            {productoSeleccionado && (
              <div className={`text-xs font-bold mb-4 p-2 rounded ${stockSuficiente ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {stockSuficiente ? `✓ Stock verificado.` : `❌ No hay stock suficiente.`}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-xs font-bold mb-1">Cant.</label><input type="number" min="1" required value={cantidad} onChange={(e) => setCantidad(e.target.value)} className="w-full border rounded-lg p-2.5 font-bold" /></div>
              <div><label className="block text-xs font-bold text-blue-600 mb-1">Precio Unit.</label><input type="number" step="0.01" required value={precioUnitario} onChange={(e) => setPrecioUnitario(e.target.value)} className="w-full border-2 border-blue-200 bg-blue-50 rounded-lg p-2.5 font-black text-blue-800" /></div>
            </div>
            <div className="mt-4"><label className="block text-xs font-bold mb-1">Descuento (Bs)</label><input type="number" step="0.1" value={descuento} onChange={(e) => setDescuento(e.target.value)} className="w-full border rounded-lg p-2.5 text-red-600 font-bold" /></div>
            <div className="mt-4 text-right bg-gray-50 p-3 rounded-lg border"><span className="text-sm text-gray-500 block">Total Factura: </span><span className="text-2xl font-black text-green-600">Bs. {totalCalculado.toFixed(2)}</span></div>
          </div>
          <button type="submit" disabled={!productoId || !stockSuficiente} className={`w-full py-3 rounded-lg font-bold text-white shadow-md transition-colors ${(!productoId || !stockSuficiente) ? 'bg-gray-400' : 'bg-green-600 hover:bg-green-700'}`}>Registrar Venta</button>
        </form>
      </div>

      {/* Historial Panel */}
      <div className="col-span-1 lg:col-span-2 space-y-6">
        {cobrandoId && (
          <div className="bg-blue-50 p-5 rounded-xl border-2 border-blue-200 shadow-md">
            <h3 className="text-md font-bold text-blue-900 mb-3">💵 Cobrar Factura VT-{cobrandoId}</h3>
            <form onSubmit={handleCobrar} className="flex flex-wrap gap-4 items-end">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Monto a Cobrar</label>
                {/* ⚡ CAMPO MODIFICADO A READONLY */}
                <input 
                  type="number" 
                  step="0.01" 
                  required 
                  readOnly 
                  value={montoCobro} 
                  onChange={(e) => setMontoCobro(e.target.value)} 
                  className="p-2 border rounded font-black text-gray-700 bg-gray-100 cursor-not-allowed outline-none" 
                  title="El monto viene de la factura y no se puede modificar"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Método</label>
                <select value={formaPago} onChange={(e) => setFormaPago(e.target.value)} className="p-2 border rounded outline-none font-bold text-gray-700">
                  <option value="QR">QR Bancario</option>
                  <option value="efectivo">Efectivo</option>
                </select>
              </div>
              <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded font-bold shadow transition-colors">Confirmar</button>
              <button type="button" onClick={() => setCobrandoId(null)} className="bg-gray-300 hover:bg-gray-400 text-gray-700 px-5 py-2 rounded font-bold transition-colors">Cancelar</button>
            </form>
          </div>
        )}

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">📑 Historial de Ventas</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider border-b-2">
                  <th className="p-3">N°</th>
                  <th className="p-3">Cliente</th>
                  <th className="p-3">Total</th>
                  <th className="p-3 text-center">Estado</th>
                  <th className="p-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {ventas.map((v) => (
                  <tr key={v.id} className="hover:bg-gray-50">
                    <td className="p-3 font-bold text-gray-600">VT-{v.id}</td>
                    <td className="p-3 font-semibold text-gray-800">{v.clienteNombre}</td>
                    <td className="p-3 font-black text-gray-900">Bs. {v.totalBs?.toFixed(2)}</td>
                    <td className="p-3 text-center">
                      {v.estadoCobro === 'pendiente' ? (
                        <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-xs font-bold">Pendiente</span>
                      ) : (
                        <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-bold">Pagado</span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      {/* ⚡ BOTÓN COBRAR ACTUALIZADO */}
                      {v.estadoCobro !== 'cobrado_total' && (
                        <button 
                          onClick={() => iniciarCobro(v)} 
                          className="bg-green-100 text-green-700 hover:bg-green-200 px-4 py-1.5 rounded-lg font-bold text-xs transition-colors shadow-sm"
                        >
                          Cobrar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {ventas.length === 0 && (
                  <tr><td colSpan="5" className="p-6 text-center text-gray-400 font-bold">No hay ventas registradas.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}