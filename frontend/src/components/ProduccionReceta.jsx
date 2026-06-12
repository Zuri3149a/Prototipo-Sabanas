import React, { useState, useEffect } from 'react';
import { notificar } from '../utils/notificaciones'; // 👈 Sistema de notificaciones activado

export default function ProduccionRecetas() {
  const [productos, setProductos] = useState([]);
  const [insumosBD, setInsumosBD] = useState([]);
  const [categoriasProd, setCategoriasProd] = useState([]); 
  const [loading, setLoading] = useState(true);
  
  const [valoresOriginales, setValoresOriginales] = useState({});
  const [valoresEditados, setValoresEditados] = useState({});

  const [mostrarFormProducto, setMostrarFormProducto] = useState(false);
  const [nuevoProducto, setNuevoProducto] = useState({ nombre: '', categoria: '', tiempoProduccion: '' });
  const [formNuevoInsumo, setFormNuevoInsumo] = useState({ productoId: null, insumoId: '', cantidad: '', margenError: '' });

  // Estados del Gestor de Categorías
  const [mostrarModalCat, setMostrarModalCat] = useState(false);
  const [nuevaCatNombre, setNuevaCatNombre] = useState('');

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [resProductos, resInsumos, resCategorias] = await Promise.all([
        fetch('http://localhost:8080/api/productos/recetas', { cache: 'no-store' }),
        fetch('http://localhost:8080/api/insumos', { cache: 'no-store' }),
        fetch('http://localhost:8080/api/categoriasproducto', { cache: 'no-store' }) 
      ]);

      if (resInsumos.ok) setInsumosBD(await resInsumos.json());
      
      if (resCategorias.ok) {
        const catData = await resCategorias.json();
        setCategoriasProd(catData);
        if (catData.length > 0 && !nuevoProducto.categoria) {
          setNuevoProducto(prev => ({ ...prev, categoria: catData[0].nombre }));
        }
      }

      if (resProductos.ok) {
        const data = await resProductos.json();
        setProductos(data);
        const estadoInicial = {};
        data.forEach(prod => {
          prod.receta.forEach(item => {
            estadoInicial[item.id] = { cantidad: String(item.cantidad), margenError: String(item.margenError) };
          });
        });
        setValoresOriginales(estadoInicial);
        setValoresEditados(estadoInicial);
      }
    } catch (err) {
      console.error(err);
      notificar.error("Error de conexión al cargar datos."); // 👈 Reemplazo
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargarDatos(); }, []);

  // --- LÓGICA DE PRODUCTOS ---
  const handleCrearProducto = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:8080/api/productos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: nuevoProducto.nombre,
          categoria: nuevoProducto.categoria,
          tiempoProduccion: parseInt(nuevoProducto.tiempoProduccion) || 0
        })
      });
      if (res.ok) {
        notificar.exito("¡Producto creado con éxito!"); // 👈 Reemplazo
        setMostrarFormProducto(false);
        setNuevoProducto({ nombre: '', categoria: categoriasProd[0]?.nombre || '', tiempoProduccion: '' });
        cargarDatos();
      } else {
        notificar.error(await res.text()); // 👈 Reemplazo
      }
    } catch (err) { console.error(err); }
  };

  const eliminarProducto = async (productoId) => {
    try {
      const res = await fetch(`http://localhost:8080/api/productos/${productoId}`, { method: 'DELETE' });
      if (res.ok) {
        notificar.exito("Producto y receta eliminados."); // 👈 Reemplazo
        cargarDatos(); 
      } else {
        notificar.error(await res.text()); // 👈 Reemplazo
      }
    } catch (err) { console.error(err); }
  };

  // --- LÓGICA DE CATEGORÍAS ---
  const handleCrearCategoria = async (e) => {
    e.preventDefault();
    if (!nuevaCatNombre) return notificar.advertencia("Escribe un nombre para la categoría."); // 👈 Reemplazo
    try {
      const res = await fetch('http://localhost:8080/api/categoriasproducto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: nuevaCatNombre })
      });
      if (res.ok) {
        notificar.exito("Categoría agregada."); // 👈 Reemplazo
        setNuevaCatNombre('');
        cargarDatos(); 
      } else {
        notificar.error(await res.text());
      }
    } catch (err) { console.error(err); }
  };

  // ⚡ LA MAGIA DE LA CONFIRMACIÓN PARA BORRAR CATEGORÍAS
  const eliminarCategoria = (id) => {
    notificar.confirmacion("¿Estás seguro de eliminar esta categoría?", async () => {
      try {
        const res = await fetch(`http://localhost:8080/api/categoriasproducto/${id}`, { method: 'DELETE' });
        if (res.ok) {
          notificar.exito("Categoría eliminada.");
          cargarDatos();
        } else {
          notificar.error(await res.text());
        }
      } catch (err) { console.error(err); }
    });
  };

  // --- LÓGICA DE RECETAS (Inputs, Edición y Guardado) ---
  const handleInputChange = (recetaId, campo, valor) => {
    setValoresEditados(prev => ({ ...prev, [recetaId]: { ...(prev[recetaId] || { cantidad: '0', margenError: '0' }), [campo]: valor } }));
  };

  const handleBlur = (recetaId, campo) => {
    const editado = valoresEditados[recetaId];
    if (!editado || editado[campo] === '' || isNaN(editado[campo])) {
      setValoresEditados(prev => ({ ...prev, [recetaId]: { ...prev[recetaId], [campo]: (valoresOriginales[recetaId] || { cantidad: '0', margenError: '0' })[campo] } }));
    }
  };

  const guardarRecetaCompleta = async (productoId) => {
    const producto = productos.find(p => p.id === productoId);
    if (!producto) return;

    const payloadLote = producto.receta.map(item => {
      const editado = valoresEditados[item.id] || { cantidad: item.cantidad, margenError: item.margenError };
      return { recetaId: item.id, cantidad: parseFloat(editado.cantidad) || 0, margenError: parseFloat(editado.margenError) || 0 };
    });

    if (payloadLote.length === 0) return notificar.advertencia("Agrega un insumo a la receta primero."); // 👈 Reemplazo

    try {
      const res = await fetch('http://localhost:8080/api/productos/recetas/actualizar-lote', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadLote)
      });
      if (res.ok) { 
        notificar.exito("¡Receta guardada con éxito!"); // 👈 Reemplazo
        cargarDatos(); 
      } else {
        notificar.error("Error al guardar la receta.");
      }
    } catch (err) { console.error(err); }
  };

  const guardarNuevoInsumo = async (productoId) => {
    if (!formNuevoInsumo.insumoId || formNuevoInsumo.cantidad === '') {
      return notificar.advertencia("Llena todos los campos del material."); // 👈 Reemplazo
    }
    try {
      const res = await fetch('http://localhost:8080/api/productos/recetas/agregar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productoId, insumoId: parseInt(formNuevoInsumo.insumoId),
          cantidad: parseFloat(formNuevoInsumo.cantidad), margenError: parseFloat(formNuevoInsumo.margenError) || 0
        })
      });
      if (res.ok) {
        notificar.exito("Material agregado a la receta."); // 👈 Reemplazo
        setFormNuevoInsumo({ productoId: null, insumoId: '', cantidad: '', margenError: '' });
        cargarDatos();
      } else {
        notificar.error(await res.text()); // 👈 Reemplazo
      }
    } catch (err) { console.error(err); }
  };

  if (loading) return <div className="p-6 text-gray-500 font-bold">Cargando módulos de producción...</div>;

  return (
    <div className="space-y-6 relative">
      
      {/* CABECERA */}
      <div className="flex justify-between items-center border-b pb-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">🧵 Fichas Técnicas de Producción</h2>
          <p className="text-sm text-gray-500 mt-1">Configura las recetas exactas para fabricar tus productos.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setMostrarModalCat(true)} className="bg-purple-100 text-purple-700 px-4 py-2 rounded-lg font-bold shadow-sm hover:bg-purple-200 border border-purple-200">
            ⚙️ Categorías
          </button>
          <button onClick={() => setMostrarFormProducto(!mostrarFormProducto)} className={`${mostrarFormProducto ? 'bg-gray-500' : 'bg-green-600'} text-white px-4 py-2 rounded-lg font-bold shadow-sm hover:opacity-90`}>
            {mostrarFormProducto ? 'Cancelar' : '+ Nuevo Producto'}
          </button>
        </div>
      </div>

      {/* MODAL GESTOR DE CATEGORÍAS */}
      {mostrarModalCat && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl shadow-2xl w-96 border-t-4 border-purple-500">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-800">⚙️ Tipos de Producto</h3>
              <button onClick={() => setMostrarModalCat(false)} className="text-gray-400 hover:text-red-500 font-black">X</button>
            </div>
            
            <form onSubmit={handleCrearCategoria} className="flex gap-2 mb-4">
              <input type="text" required placeholder="Ej. Cortinas" value={nuevaCatNombre} onChange={e => setNuevaCatNombre(e.target.value)} className="w-full border p-2 rounded outline-none focus:border-purple-400 font-bold text-sm" />
              <button type="submit" className="bg-purple-600 text-white px-4 rounded font-bold hover:bg-purple-700">+</button>
            </form>

            <div className="max-h-60 overflow-y-auto border rounded-lg">
              <table className="w-full text-left text-sm">
                <tbody className="divide-y divide-gray-100">
                  {categoriasProd.map(cat => (
                    <tr key={cat.id} className="hover:bg-gray-50">
                      <td className="p-3 font-bold text-gray-700">{cat.nombre}</td>
                      <td className="p-3 text-right">
                        <button onClick={() => eliminarCategoria(cat.id)} className="text-gray-400 hover:text-red-500 font-black text-lg">×</button>
                      </td>
                    </tr>
                  ))}
                  {categoriasProd.length === 0 && <tr><td className="p-4 text-center text-gray-400 text-xs">No hay categorías.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* FORMULARIO NUEVO PRODUCTO */}
      {mostrarFormProducto && (
        <form onSubmit={handleCrearProducto} className="bg-green-50 p-6 rounded-xl border border-green-200 shadow-sm flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-bold text-green-800 uppercase mb-1">Nombre del Producto</label>
            <input type="text" required placeholder="Ej. Funda Queen Size" value={nuevoProducto.nombre} onChange={e => setNuevoProducto({...nuevoProducto, nombre: e.target.value})} className="w-full p-2.5 rounded border outline-none focus:border-green-400" />
          </div>
          <div className="w-56">
            <label className="block text-xs font-bold text-green-800 uppercase mb-1">Categoría</label>
            <select required value={nuevoProducto.categoria} onChange={e => setNuevoProducto({...nuevoProducto, categoria: e.target.value})} className="w-full p-2.5 rounded border outline-none bg-white font-bold text-gray-700">
              {categoriasProd.map(c => <option key={c.id} value={c.nombre}>{c.nombre}</option>)}
            </select>
          </div>
          <div className="w-32">
            <label className="block text-xs font-bold text-green-800 uppercase mb-1">Costura (min)</label>
            <input type="number" required min="1" placeholder="Min" value={nuevoProducto.tiempoProduccion} onChange={e => setNuevoProducto({...nuevoProducto, tiempoProduccion: e.target.value})} className="w-full p-2.5 rounded border outline-none" />
          </div>
          <button type="submit" className="bg-green-600 hover:bg-green-700 text-white px-6 py-2.5 rounded font-bold shadow">Crear</button>
        </form>
      )}

      {/* TARJETAS DE RECETAS */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {productos.map((prod) => (
          <div key={prod.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider bg-purple-100 text-purple-800 px-2 py-1 rounded">{prod.categoria}</span>
                  <h3 className="text-xl font-bold text-gray-800 mt-2">{prod.nombre}</h3>
                </div>
                
                <div className="flex flex-col items-end gap-2">
                  <button 
                    onClick={() => { 
                      notificar.confirmacion(`¿Seguro de eliminar "${prod.nombre}"?`, () => eliminarProducto(prod.id)); 
                    }} 
                    className="text-gray-300 hover:text-red-500 transition-colors" 
                    title="Eliminar producto"
                  >                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                  <div className="text-xs text-gray-500 font-bold bg-gray-100 px-3 py-1.5 rounded-lg border">⏳ Costura: {prod.tiempoProduccion} min</div>
                </div>
              </div>

              <div className="space-y-3 mt-4">
                {prod.receta.length === 0 && <p className="text-sm text-red-500 font-semibold italic">Este producto no tiene insumos.</p>}
                
                {prod.receta.map((item) => {
                  const editado = valoresEditados[item.id] || { cantidad: '0', margenError: '0' };
                  const cant = parseFloat(editado.cantidad) || 0;
                  const err = parseFloat(editado.margenError) || 0;
                  const cantidadTotalConError = cant * (1 + (err / 100));
                  const unidadMedida = item.unidadInsumo || 'ud';

                  return (
                    <div key={item.id} className="bg-gray-50 p-3 rounded-lg border border-gray-200 relative">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-sm text-gray-700">📍 {item.nombreInsumo} <span className="text-gray-400 font-medium text-xs ml-1">({unidadMedida})</span></span>
                        <span className="text-xs font-black text-blue-700 bg-blue-100 px-2 py-0.5 rounded">Total req: {cantidadTotalConError.toFixed(2)} {unidadMedida}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-500 uppercase">Cant. Base <span className="text-blue-500 lowercase">({unidadMedida})</span></label>
                          <input type="text" value={editado.cantidad} onChange={(e) => handleInputChange(item.id, 'cantidad', e.target.value)} onBlur={() => handleBlur(item.id, 'cantidad')} className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded bg-white font-bold text-gray-800 outline-none focus:ring-2 focus:ring-blue-400" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-500 uppercase">Margen Error (%)</label>
                          <input type="text" value={editado.margenError} onChange={(e) => handleInputChange(item.id, 'margenError', e.target.value)} onBlur={() => handleBlur(item.id, 'margenError')} className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded bg-white font-bold text-red-600 outline-none focus:ring-2 focus:ring-blue-400" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {prod.receta.length > 0 && (
                <button onClick={() => guardarRecetaCompleta(prod.id)} className="w-full mt-5 bg-gray-800 hover:bg-black text-white font-bold py-3.5 rounded-lg shadow-md transition-colors">💾 Guardar Receta Completa</button>
              )}

              <div className="mt-5 pt-4 border-t border-gray-100">
                {formNuevoInsumo.productoId === prod.id ? (
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 shadow-inner">
                    <h4 className="text-xs font-bold text-blue-800 uppercase mb-3">Vincular Nuevo Material</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">Insumo del Almacén</label>
                        <select value={formNuevoInsumo.insumoId} onChange={(e) => setFormNuevoInsumo({...formNuevoInsumo, insumoId: e.target.value})} className="w-full border rounded p-2 text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-400 bg-white">
                          <option value="">Selecciona qué material agregar...</option>
                          {insumosBD.map(i => <option key={i.id} value={i.id}>{i.nombre} (Stock: {i.stockActual} {i.unidad || 'ud'})</option>)}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1">Cant. a usar</label>
                          <input type="number" step="0.1" min="0" value={formNuevoInsumo.cantidad} onChange={(e) => setFormNuevoInsumo({...formNuevoInsumo, cantidad: e.target.value})} className="w-full border rounded p-2 text-sm font-bold bg-white" placeholder="Ej. 2.5" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1">Merma (%)</label>
                          <input type="number" min="0" value={formNuevoInsumo.margenError} onChange={(e) => setFormNuevoInsumo({...formNuevoInsumo, margenError: e.target.value})} className="w-full border rounded p-2 text-sm font-bold text-red-600 bg-white" placeholder="Ej. 5" />
                        </div>
                      </div>
                      <div className="flex gap-2 justify-end pt-2">
                        <button onClick={() => setFormNuevoInsumo({ productoId: null, insumoId: '', cantidad: '', margenError: '' })} className="px-3 py-1.5 text-xs font-bold text-gray-600 hover:bg-gray-200 rounded">Cancelar</button>
                        <button onClick={() => guardarNuevoInsumo(prod.id)} className="px-4 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded shadow">+ Añadir a Receta</button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => setFormNuevoInsumo({ productoId: prod.id, insumoId: '', cantidad: '', margenError: 0 })} className="w-full py-2.5 border-2 border-dashed border-gray-300 rounded-lg text-sm font-bold text-gray-500 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 transition-colors">
                    + Agregar Material a la Receta
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}