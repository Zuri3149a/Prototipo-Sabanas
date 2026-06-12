import React, { useState, useEffect } from 'react';
import { notificar } from '../utils/notificaciones'; 

export default function DashboardPG() {
  const [productosBD, setProductosBD] = useState([]);
  const [insumosBD, setInsumosBD] = useState([]);
  const [loading, setLoading] = useState(true);

  // ⚡ NUEVOS ESTADOS FINANCIEROS Y DE NÓMINA
  const [resumenFinanciero, setResumenFinanciero] = useState({ ingresos: 0, costos: 0 });
  const [costoMO, setCostoMO] = useState(0); 

  // Estados estructurados según la tabla cif_mensual
  const [parametros, setParametros] = useState({
    id: 0, luz: 0, agua: 0, internet: 0, transpCompras: 0, transpEntregas: 0,
    tiempoPerdido: 0, depreciacion: 0, mantenimiento: 0, arriendo: 0, otros: 0,
    minutosProducidos: 1, cifPorMinuto: 0, margen: 30
  });

  const [mostrarModalCif, setMostrarModalCif] = useState(false);
  const [formCif, setFormCif] = useState({});

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [resProductos, resInsumos, resParam, resFinanzas, resMO] = await Promise.all([
        fetch('http://localhost:8080/api/productos/recetas', { cache: 'no-store' }),
        fetch('http://localhost:8080/api/insumos', { cache: 'no-store' }),
        fetch('http://localhost:8080/api/configuracion/parametros', { cache: 'no-store' }).catch(() => null),
        fetch('http://localhost:8080/api/ventas/resumen-financiero', { cache: 'no-store' }).catch(() => null), // 👈 Lee Ingresos y Costos reales
        fetch('http://localhost:8080/api/trabajadores/costo-mo-minuto', { cache: 'no-store' }).catch(() => null) // 👈 Lee costo laboral real
      ]);

      if (resProductos.ok) setProductosBD(await resProductos.json());
      if (resInsumos.ok) setInsumosBD(await resInsumos.json());
      
      if (resParam && resParam.ok) {
        const data = await resParam.json();
        setParametros(data);
        setFormCif(data); 
      }
      
      if (resFinanzas && resFinanzas.ok) {
        setResumenFinanciero(await resFinanzas.json());
      }

      if (resMO && resMO.ok) {
        const dataMO = await resMO.json();
        setCostoMO(dataMO.costoPorMinuto);
      }

    } catch (err) {
      notificar.error("Error al sincronizar datos financieros.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargarDatos(); }, []);

  const enviarCambiosBackend = async (datos) => {
    try {
      const res = await fetch('http://localhost:8080/api/configuracion/parametros', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos)
      });
      if (res.ok) {
        notificar.exito("Matriz actualizada. Recalculando sistema...");
        await cargarDatos();
      }
    } catch (err) { notificar.error("Error al guardar la matriz."); }
  };

  const handleGuardarCif = () => {
    const nuevosDatos = {
      ...parametros,
      luz: parseFloat(formCif.luz) || 0,
      agua: parseFloat(formCif.agua) || 0,
      internet: parseFloat(formCif.internet) || 0,
      transpCompras: parseFloat(formCif.transpCompras) || 0,
      transpEntregas: parseFloat(formCif.transpEntregas) || 0,
      tiempoPerdido: parseFloat(formCif.tiempoPerdido) || 0,
      depreciacion: parseFloat(formCif.depreciacion) || 0,
      mantenimiento: parseFloat(formCif.mantenimiento) || 0,
      arriendo: parseFloat(formCif.arriendo) || 0,
      otros: parseFloat(formCif.otros) || 0,
      minutosProducidos: parseInt(formCif.minutosProducidos) || 1
    };
    enviarCambiosBackend(nuevosDatos);
    setMostrarModalCif(false);
  };

  const handleMargenChange = (e) => {
    const val = parseFloat(e.target.value) || 0;
    setParametros(prev => ({ ...prev, margen: val }));
  };

  const handleMargenBlur = () => {
    enviarCambiosBackend(parametros);
  };

  const sumaCifModal = (parseFloat(formCif.luz)||0) + (parseFloat(formCif.agua)||0) + (parseFloat(formCif.internet)||0) +
                       (parseFloat(formCif.transpCompras)||0) + (parseFloat(formCif.transpEntregas)||0) + (parseFloat(formCif.tiempoPerdido)||0) +
                       (parseFloat(formCif.depreciacion)||0) + (parseFloat(formCif.mantenimiento)||0) + (parseFloat(formCif.arriendo)||0) + (parseFloat(formCif.otros)||0);
  
  const cifPorMinutoModal = formCif.minutosProducidos > 0 ? (sumaCifModal / formCif.minutosProducidos) : 0;

  // ⚡ MATEMÁTICA EN VIVO DEL DASHBOARD
  const gastosFijosMes = sumaCifModal; // Lo que configuraste en tu matriz de gastos operativos
  const utilidadNetaReal = resumenFinanciero.ingresos - resumenFinanciero.costos - gastosFijosMes;

  if (loading) return <div className="p-6 text-gray-500 font-bold">Abriendo libros contables y analizando recetas...</div>;

  return (
    <div className="space-y-6">
      
      {/* HEADER BAR */}
      <div className="flex justify-between items-center border-b pb-4">
        <h2 className="text-2xl font-bold text-gray-800">📊 Estado de Resultados (P&G)</h2>
        <span className="text-sm font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full">Mes Actual</span>
      </div>

      {/* ⚡ BLOQUE KPIs DINÁMICOS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-5 rounded-xl border border-gray-200 border-l-4 border-l-green-500 shadow-sm">
          <p className="text-xs text-gray-400 uppercase font-bold mb-1">Ingresos por Ventas</p>
          <p className="text-2xl font-black text-gray-800">Bs. {resumenFinanciero.ingresos.toLocaleString('es-BO', {minimumFractionDigits: 2})}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-200 border-l-4 border-l-orange-400 shadow-sm">
          <p className="text-xs text-gray-400 uppercase font-bold mb-1">Costo de Producción</p>
          <p className="text-2xl font-black text-gray-800">Bs. {resumenFinanciero.costos.toLocaleString('es-BO', {minimumFractionDigits: 2})}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-200 border-l-4 border-l-red-500 shadow-sm">
          <p className="text-xs text-gray-400 uppercase font-bold mb-1">Gastos Fijos Mensuales</p>
          <p className="text-2xl font-black text-gray-800">Bs. {gastosFijosMes.toLocaleString('es-BO', {minimumFractionDigits: 2})}</p>
        </div>
        <div className={`bg-white p-5 rounded-xl border border-gray-200 border-l-4 shadow-sm ${utilidadNetaReal >= 0 ? 'border-l-blue-600' : 'border-l-red-600'}`}>
          <p className={`text-xs uppercase font-bold mb-1 ${utilidadNetaReal >= 0 ? 'text-blue-600' : 'text-red-600'}`}>Utilidad Neta</p>
          <p className={`text-2xl font-black ${utilidadNetaReal >= 0 ? 'text-blue-700' : 'text-red-700'}`}>
            Bs. {utilidadNetaReal.toLocaleString('es-BO', {minimumFractionDigits: 2})}
          </p>
        </div>
      </div>

      {/* SECCIÓN MATRIZ DE PRECIOS */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-bold text-gray-800">📈 Estructura Operativa en Tiempo Real</h3>
          
          <div className="flex gap-4 items-center">
            <div className="flex items-center bg-green-50 px-3 py-1.5 rounded-lg border border-green-300 shadow-sm">
              <span className="text-sm font-bold text-green-800 mr-2">Utilidad:</span>
              <input 
                type="number" 
                value={parametros.margen} 
                onChange={handleMargenChange}
                onBlur={handleMargenBlur}
                className="w-16 p-1 text-center font-black text-green-700 bg-white border border-green-400 rounded outline-none" 
              />
              <span className="text-sm font-bold text-green-800 ml-1">%</span>
            </div>
            
            <button 
              onClick={() => setMostrarModalCif(true)}
              className="text-sm font-bold bg-purple-100 text-purple-700 hover:bg-purple-200 px-4 py-2.5 rounded-lg transition-colors border border-purple-200 shadow-sm"
            >
              ⚙️ Matriz CIF (Minuto: {parametros.cifPorMinuto.toFixed(4)} Bs)
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-[10px] uppercase tracking-wider text-gray-500 border-b-2 border-gray-200">
                <th className="p-4 font-black">Producto</th>
                <th className="p-4 font-black text-red-500">Mat. Prima</th>
                <th className="p-4 font-black text-orange-500" title={`Calculado a Bs. ${costoMO.toFixed(4)} / min`}>Mano Obra (MO)</th>
                <th className="p-4 font-black text-purple-500">CIF Aplicado</th>
                <th className="p-4 font-black text-gray-800">Costo Base</th>
                <th className="p-4 font-black text-blue-600">Precio de Venta (+ IVA)</th>
                <th className="p-4 font-black text-green-600">Margen Libre</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {productosBD.map((prod) => {
                let costoMP = 0;
                prod.receta.forEach(item => {
                  const insumo = insumosBD.find(i => i.id === item.insumoId);
                  const precioU = insumo ? insumo.precioUnitario : 0;
                  costoMP += item.cantidad * (1 + (item.margenError / 100)) * precioU;
                });

                // ⚡ AHORA LA TABLA USA TU NÓMINA DE EMPLEADOS REAL
                const costoManoObraReal = prod.tiempoProduccion * costoMO; 
                const costoCifProducto = prod.tiempoProduccion * parametros.cifPorMinuto;
                
                const costoTotal = costoMP + costoManoObraReal + costoCifProducto;
                const utilidad = costoTotal * (parametros.margen / 100); 
                const precioVenta = (costoTotal + utilidad) * 1.13; // IVA 13%

                return (
                  <tr key={prod.id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4">
                      <p className="font-bold text-gray-800">{prod.nombre}</p>
                      <p className="text-xs text-gray-400 font-bold">⏱️ {prod.tiempoProduccion} min en línea</p>
                    </td>
                    <td className="p-4 font-bold text-red-500">{costoMP.toFixed(2)} Bs</td>
                    <td className="p-4 font-bold text-orange-500">{costoManoObraReal.toFixed(2)} Bs</td>
                    <td className="p-4 font-bold text-purple-500">{costoCifProducto.toFixed(2)} Bs</td>
                    <td className="p-4 font-black text-gray-900 text-lg">{costoTotal.toFixed(2)} Bs</td>
                    <td className="p-4 font-black text-blue-700 bg-blue-50/50 text-lg">{precioVenta.toFixed(2)} Bs</td>
                    <td className="p-4">
                      <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-black border border-green-200">
                        +{utilidad.toFixed(2)} Bs
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL DETALLADO */}
      {mostrarModalCif && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-xl shadow-2xl w-full max-w-2xl border-t-4 border-purple-500 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-xl font-bold text-gray-800">⚙️ Parámetros CIF Mensuales </h3>
              <button onClick={() => setMostrarModalCif(false)} className="text-gray-400 hover:text-red-500 font-black">X</button>
            </div>
            <p className="text-xs text-gray-500 mb-4 border-b pb-2">
              Modifica los costos operativos reales reflejados en tu esquema de base de datos.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div><label className="block text-[11px] font-bold text-gray-600 uppercase">💡 Luz</label><input type="number" value={formCif.luz} onChange={e => setFormCif({...formCif, luz: e.target.value})} className="w-full border p-2 rounded text-sm font-bold" /></div>
              <div><label className="block text-[11px] font-bold text-gray-600 uppercase">💧 Agua</label><input type="number" value={formCif.agua} onChange={e => setFormCif({...formCif, agua: e.target.value})} className="w-full border p-2 rounded text-sm font-bold" /></div>
              <div><label className="block text-[11px] font-bold text-gray-600 uppercase">🌐 Internet</label><input type="number" value={formCif.internet} onChange={e => setFormCif({...formCif, internet: e.target.value})} className="w-full border p-2 rounded text-sm font-bold" /></div>
              <div><label className="block text-[11px] font-bold text-purple-600 uppercase">🚚 Transp. Compras</label><input type="number" value={formCif.transpCompras} onChange={e => setFormCif({...formCif, transpCompras: e.target.value})} className="w-full border border-purple-300 bg-purple-50 p-2 rounded text-sm font-bold" /></div>
              <div><label className="block text-[11px] font-bold text-purple-600 uppercase">📦 Transp. Entregas</label><input type="number" value={formCif.transpEntregas} onChange={e => setFormCif({...formCif, transpEntregas: e.target.value})} className="w-full border border-purple-300 bg-purple-50 p-2 rounded text-sm font-bold" /></div>
              <div><label className="block text-[11px] font-bold text-gray-600 uppercase">⏳ Tiempo Perdido</label><input type="number" value={formCif.tiempoPerdido} onChange={e => setFormCif({...formCif, tiempoPerdido: e.target.value})} className="w-full border p-2 rounded text-sm font-bold" /></div>
              <div><label className="block text-[11px] font-bold text-gray-600 uppercase">📉 Depreciación</label><input type="number" value={formCif.depreciacion} onChange={e => setFormCif({...formCif, depreciacion: e.target.value})} className="w-full border p-2 rounded text-sm font-bold" /></div>
              <div><label className="block text-[11px] font-bold text-gray-600 uppercase">🔧 Mantenimiento</label><input type="number" value={formCif.mantenimiento} onChange={e => setFormCif({...formCif, mantenimiento: e.target.value})} className="w-full border p-2 rounded text-sm font-bold" /></div>
              <div><label className="block text-[11px] font-bold text-gray-600 uppercase">🏢 Arriendo</label><input type="number" value={formCif.arriendo} onChange={e => setFormCif({...formCif, arriendo: e.target.value})} className="w-full border p-2 rounded text-sm font-bold" /></div>
              <div><label className="block text-[11px] font-bold text-gray-600 uppercase">🧩 Otros Gastos</label><input type="number" value={formCif.otros} onChange={e => setFormCif({...formCif, otros: e.target.value})} className="w-full border p-2 rounded text-sm font-bold" /></div>
              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-blue-600 uppercase">⏱️ Minutos Producidos al Mes</label>
                <input type="number" value={formCif.minutosProducidos} onChange={e => setFormCif({...formCif, minutosProducidos: e.target.value})} className="w-full border border-blue-300 bg-blue-50 p-2 rounded text-sm font-black text-blue-800" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 bg-gray-900 p-4 rounded-xl text-white mb-6">
              <div>
                <span className="text-xs font-bold uppercase text-gray-400 block">Suma CIF Total:</span>
                <span className="text-lg font-black text-orange-400">Bs. {sumaCifModal.toFixed(2)}</span>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold uppercase text-gray-400 block">CIF por Minuto de Costura:</span>
                <span className="text-xl font-black text-green-400">Bs. {cifPorMinutoModal.toFixed(4)}</span>
              </div>
            </div>
            
            <button onClick={handleGuardarCif} className="w-full py-3.5 font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-md transition-all">
              💾 Guardar en Lote y Recalcular Sistema
            </button>
          </div>
        </div>
      )}

    </div>
  );
}