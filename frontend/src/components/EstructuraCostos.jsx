import React, { useState, useEffect } from 'react';
import { notificar } from '../utils/notificaciones'; // Importamos el sistema de notificaciones
export default function EstructuraCostos() {
  const [insumosBD, setInsumosBD] = useState([]);
  const [productosBD, setProductosBD] = useState([]);
  const [loading, setLoading] = useState(true);

  const [tipoVenta, setTipoVenta] = useState('minorista');
  const margenGanancia = tipoVenta === 'minorista' ? 50 : 30;

  useEffect(() => {
    // MAGIA AQUÍ: Obligamos a React a leer la Base de Datos fresca, sin usar memoria caché
    Promise.all([
      fetch('http://localhost:8080/api/insumos', { cache: 'no-store' }).then(res => res.json()),
      fetch('http://localhost:8080/api/productos/recetas', { cache: 'no-store' }).then(res => res.json())
    ])
    .then(([insumosData, productosData]) => {
      setInsumosBD(insumosData);
      setProductosBD(productosData);
      setLoading(false);
    })
    .catch(err => {
      console.error("Error al cargar datos cruzados:", err);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-6 text-gray-500 font-bold">Conectando Almacén y Producción...</div>;

  // Costos Fijos Base (A futuro vendrán de tu tabla CIF)
  const cifUnitario = 27.88; 
  const tarifaMoPorMinuto = 0.26; // Ej. 15.6 Bs la hora

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mt-6 space-y-6">
      
      {/* CABECERA */}
      <div className="flex justify-between items-center border-b pb-4">
        <h3 className="text-xl font-bold text-gray-800">📊 Precios Facturados (Sincronizado en Tiempo Real)</h3>
        
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button 
            onClick={() => setTipoVenta('mayorista')}
            className={`px-4 py-2 rounded-md text-sm font-bold transition-all ${tipoVenta === 'mayorista' ? 'bg-blue-600 text-white shadow' : 'text-gray-600 hover:bg-gray-200'}`}
          >
            📦 Por Mayor (+100 uds) - 30%
          </button>
          <button 
            onClick={() => setTipoVenta('minorista')}
            className={`px-4 py-2 rounded-md text-sm font-bold transition-all ${tipoVenta === 'minorista' ? 'bg-green-600 text-white shadow' : 'text-gray-600 hover:bg-gray-200'}`}
          >
            🛍️ Al Detalle (Unitario) - 50%
          </button>
        </div>
      </div>

      {/* TABLA DE RESULTADOS DINÁMICOS CRUZADOS CON LA BD */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b-2 border-gray-200 text-xs uppercase tracking-wider text-gray-500">
              <th className="p-3 font-bold">Producto</th>
              <th className="p-3 font-bold text-red-500">Mat. Prima</th>
              <th className="p-3 font-bold text-orange-500">Mano Obra</th>
              <th className="p-3 font-bold text-purple-500">CIF Fijo</th>
              <th className="p-3 font-bold text-gray-800">Costo Total Base</th>
              <th className="p-3 font-bold text-blue-600 bg-blue-50">Precio Venta (c/ IVA)</th>
              <th className="p-3 font-bold text-green-600">Utilidad Libre</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {productosBD.map((prod) => {
              
              // 1. CÁLCULO DE MATERIA PRIMA REAL (Cantidades de BD * Precios de BD)
              let costoMP = 0;
              prod.receta.forEach(item => {
                const insumoAlmacen = insumosBD.find(i => i.id === item.insumoId);
                const precioUnidad = insumoAlmacen ? insumoAlmacen.precioUnitario : 0;
                
                // Aplicamos el margen de error real de la base de datos
                const cantidadReal = item.cantidad * (1 + (item.margenError / 100));
                
                costoMP += cantidadReal * precioUnidad;
              });

              // 2. CÁLCULO DE MANO DE OBRA 
              const costoMO = prod.tiempoProduccion * tarifaMoPorMinuto;
              
              // 3. COSTO TOTAL Y FÓRMULAS
              const costoTotal = costoMP + costoMO + cifUnitario;
              
              const montoUtilidad = costoTotal * (margenGanancia / 100);
              const baseImponible = costoTotal + montoUtilidad;
              const iva = baseImponible * 0.13;
              const precioFacturado = baseImponible + iva;
              const gananciaReal = precioFacturado - costoTotal - iva; 

              return (
                <tr key={prod.id} className="hover:bg-gray-50 transition-colors">
                  <td className="p-3">
                    <span className="font-bold text-gray-800 block">{prod.nombre}</span>
                    <span className="text-xs text-gray-400">⏱ {prod.tiempoProduccion} min</span>
                  </td>
                  <td className="p-3 text-sm font-semibold text-red-600">{costoMP.toFixed(2)} Bs</td>
                  <td className="p-3 text-sm text-gray-600">{costoMO.toFixed(2)} Bs</td>
                  <td className="p-3 text-sm text-gray-600">{cifUnitario.toFixed(2)} Bs</td>
                  <td className="p-3 text-sm font-black text-gray-900">{costoTotal.toFixed(2)} Bs</td>
                  
                  <td className="p-3 font-black text-blue-700 bg-blue-50 text-lg border-l border-r border-blue-100">
                    {precioFacturado.toFixed(2)} Bs
                  </td>
                  
                  <td className="p-3">
                    <span className="bg-green-100 text-green-800 px-3 py-1 rounded-md text-sm font-bold block w-max">
                      +{gananciaReal.toFixed(2)} Bs
                    </span>
                  </td>
                </tr>
              );
            })}
            
            {productosBD.length === 0 && (
              <tr><td colSpan="7" className="p-4 text-center text-gray-400">No hay productos registrados en PostgreSQL.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}