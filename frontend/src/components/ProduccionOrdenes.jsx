import React, { useState, useEffect } from 'react';
import { notificar } from '../utils/notificaciones'; // 👈 Notificaciones activadas

export default function ProduccionOrdenes() {
  const [productosBD, setProductosBD] = useState([]);
  const [insumosBD, setInsumosBD] = useState([]);
  const [trabajadoresBD, setTrabajadoresBD] = useState([]); // 👈 Nuevo estado para la nómina
  const [historial, setHistorial] = useState([]); 
  const [loadingDatos, setLoadingDatos] = useState(true);

  const [productoId, setProductoId] = useState('');
  const [trabajadorId, setTrabajadorId] = useState(''); // 👈 Estado para el costurero asignado
  const [cantidad, setCantidad] = useState(1);
  
  const [loadingProceso, setLoadingProceso] = useState(false);

  const cargarDatosYHistorial = async () => {
    try {
      const [productosRes, insumosRes, historialRes, trabRes] = await Promise.all([
        fetch('http://localhost:8080/api/productos/recetas', { cache: 'no-store' }).then(r => r.json()),
        fetch('http://localhost:8080/api/insumos', { cache: 'no-store' }).then(r => r.json()),
        fetch('http://localhost:8080/api/produccion/historial', { cache: 'no-store' }).then(r => r.json()).catch(() => []),
        fetch('http://localhost:8080/api/trabajadores', { cache: 'no-store' }).then(r => r.json()).catch(() => []) // 👈 Cargamos RRHH
      ]);
      setProductosBD(productosRes);
      setInsumosBD(insumosRes);
      setHistorial(historialRes);
      if (trabRes) setTrabajadoresBD(trabRes);
    } catch (err) {
      notificar.error("Error al sincronizar con el servidor.");
    } finally {
      setLoadingDatos(false);
    }
  };

  useEffect(() => {
    cargarDatosYHistorial();
  }, []);

  const productoSeleccionado = productosBD.find(p => p.id === parseInt(productoId));
  let analisisViabilidad = [];
  let esPosibleProducir = false;

  if (productoSeleccionado && cantidad > 0) {
    esPosibleProducir = true;
    analisisViabilidad = productoSeleccionado.receta.map(itemReceta => {
      const insumo = insumosBD.find(i => i.id === itemReceta.insumoId);
      const stockDisponible = insumo ? insumo.stockActual : 0;
      const requerimientoTotal = itemReceta.cantidad * (1 + (itemReceta.margenError / 100)) * cantidad;
      const alcanza = stockDisponible >= requerimientoTotal;
      if (!alcanza) esPosibleProducir = false;

      return {
        id: itemReceta.id,
        nombre: itemReceta.nombreInsumo,
        requerido: requerimientoTotal,
        disponible: stockDisponible,
        faltante: alcanza ? 0 : requerimientoTotal - stockDisponible,
        alcanza: alcanza
      };
    });
    if (analisisViabilidad.length === 0) esPosibleProducir = false;
  }

  const handleProcesar = async (e) => {
    e.preventDefault();
    if (!esPosibleProducir) return notificar.advertencia("No hay material suficiente para producir.");

    setLoadingProceso(true);

    try {
      const response = await fetch('http://localhost:8080/api/produccion/procesar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productoId: parseInt(productoId),
          cantidadAFabricar: parseInt(cantidad),
          trabajadorId: trabajadorId ? parseInt(trabajadorId) : null // 👈 Mandamos quién fabricó esto
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.Mensaje || "Error al procesar la producción");

      notificar.exito(`¡Orden registrada con éxito! Código: ${data.orden || 'Generado'}`); // 👈 Reemplazo visual elegante
      
      setProductoId('');
      setCantidad(1);
      setTrabajadorId('');
      
      await cargarDatosYHistorial();

    } catch (err) {
      notificar.error(err.message); // 👈 Reemplazo de error
    } finally {
      setLoadingProceso(false);
    }
  };

  if (loadingDatos) return <div className="p-6 text-gray-500 font-bold">Cargando módulos de producción...</div>;

  return (
    <div className="space-y-10">
      {/* SECCIÓN 1: FORMULARIO */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 max-w-4xl relative">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">⚙️ Lanzar Orden de Producción</h2>
        <form onSubmit={handleProcesar} className="space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-gray-50 p-6 rounded-lg border border-gray-200">
            {/* ⚡ NUEVO: Asignación de Costurero */}
            <div className="md:col-span-1">
              <label className="block text-sm font-bold text-purple-700 mb-2">Costurero Responsable</label>
              <select 
                value={trabajadorId} onChange={(e) => setTrabajadorId(e.target.value)}
                className="w-full border border-purple-200 rounded-lg p-3 font-semibold text-gray-800 bg-purple-50 outline-none focus:ring-2 focus:ring-purple-400"
              >
                <option value="">-- Sin asignar --</option>
                {trabajadoresBD.filter(t => t.activo).map(t => (
                  <option key={t.id} value={t.id}>👤 {t.nombre.split(' ')[0]} ({t.rol})</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-1">
              <label className="block text-sm font-bold text-gray-700 mb-2">Producto a Fabricar</label>
              <select 
                required value={productoId} onChange={(e) => setProductoId(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-3 font-semibold text-gray-800 bg-white"
              >
                <option value="">-- Selecciona Producto --</option>
                {productosBD.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
            </div>
            
            <div className="md:col-span-1">
              <label className="block text-sm font-bold text-gray-700 mb-2">Cantidad (Unidades)</label>
              <input type="number" required min="1" value={cantidad} onChange={(e) => setCantidad(e.target.value)} className="w-full border border-gray-300 rounded-lg p-3 font-bold text-center" />
            </div>
          </div>

          {productoSeleccionado && (
            <div className={`p-5 rounded-lg border-2 ${esPosibleProducir ? 'border-green-400 bg-green-50' : 'border-red-400 bg-red-50'}`}>
              <h3 className={`font-bold mb-3 ${esPosibleProducir ? 'text-green-800' : 'text-red-800'}`}>
                {esPosibleProducir ? "✅ Stock Verificado Disponible" : "❌ No hay material suficiente en Almacén"}
              </h3>
              <div className="space-y-2">
                {analisisViabilidad.map((item, idx) => (
                  <div key={idx} className="flex justify-between bg-white p-3 rounded border border-gray-100 text-sm">
                    <span className="font-bold text-gray-700">{item.nombre}</span>
                    <span>Requerido: {item.requerido.toFixed(2)} | Disp: {item.disponible.toFixed(2)}</span>
                    {item.alcanza ? <span className="text-green-600 font-bold">✓ OK</span> : <span className="text-red-600 font-bold">Faltan {item.faltante.toFixed(2)}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <button type="submit" disabled={!esPosibleProducir || loadingProceso} className={`w-full py-3.5 rounded-lg font-bold text-white shadow-md transition-colors ${esPosibleProducir ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-400 cursor-not-allowed'}`}>
            {loadingProceso ? 'Procesando Producción...' : 'Procesar Producción'}
          </button>
        </form>
      </div>

      {/* SECCIÓN 2: TABLA DE HISTORIAL (ABAJO) */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 max-w-4xl">
        <h3 className="text-xl font-bold text-gray-800 mb-4">📜 Historial de Órdenes Procesadas</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-600 text-xs uppercase border-b border-gray-200">
                <th className="p-4 font-bold">Código de Orden</th>
                <th className="p-4 font-bold">Producto Fabricado</th>
                <th className="p-4 font-bold text-center">Cantidad</th>
                <th className="p-4 font-bold text-right">Costo Absoluto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {historial.map((h, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="p-4 font-mono font-bold text-blue-600">{h.numero}</td>
                  <td className="p-4 text-gray-800 font-semibold">{h.producto}</td>
                  <td className="p-4 text-center font-bold text-gray-700">{h.cantidad} uds</td>
                  <td className="p-4 text-right font-black text-green-600">Bs. {h.costoTotal?.toFixed(2)}</td>
                </tr>
              ))}
              {historial.length === 0 && (
                <tr><td colSpan="4" className="p-4 text-center text-gray-400">No hay órdenes registradas históricamente.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}