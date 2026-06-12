import React, { useState, useEffect } from 'react';
import { notificar } from '../utils/notificaciones'; // 👈 1. Importamos la magia

export default function StockInsumos() {
  const [insumos, setInsumos] = useState([]);
  const [productos, setProductos] = useState([]); 
  const [categorias, setCategorias] = useState([]); 
  const [loading, setLoading] = useState(true);

  const [editandoId, setEditandoId] = useState(null);
  const [valoresEdicion, setValoresEdicion] = useState({ precio: "", stock: "" });
  const [mostrarFormInsumo, setMostrarFormInsumo] = useState(false);
  const [nuevoInsumo, setNuevoInsumo] = useState({ nombre: "", categoriaId: 1, precioUnitario: "", stockActual: 0 });

  const [mostrarFormCategoria, setMostrarFormCategoria] = useState(false);
  const [nuevaCategoria, setNuevaCategoria] = useState({ nombre: "", unidad: "mts" });

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [resInsumos, resProductos, resCategorias] = await Promise.all([
        fetch('http://localhost:8080/api/insumos', { cache: 'no-store' }),
        fetch('http://localhost:8080/api/productos/recetas', { cache: 'no-store' }),
        fetch('http://localhost:8080/api/categoriasinsumo', { cache: 'no-store' }) 
      ]);

      if (resInsumos.ok) setInsumos(await resInsumos.json());
      if (resProductos.ok) setProductos(await resProductos.json());
      if (resCategorias.ok) setCategorias(await resCategorias.json());
      
    } catch (err) {
      console.error(err);
      notificar.error("Error de conexión al servidor."); // 👈 2. Reemplazo
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargarDatos(); }, []);

  // --- LÓGICA DE INSUMOS ---
  const handleAgregarInsumo = async (e) => {
    e.preventDefault();
    if (!nuevoInsumo.nombre || !nuevoInsumo.precioUnitario) {
      return notificar.advertencia("Llena el nombre y precio del insumo."); // 👈 3. Reemplazo
    }
    
    try {
      const res = await fetch('http://localhost:8080/api/insumos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: nuevoInsumo.nombre,
          categoriaId: parseInt(nuevoInsumo.categoriaId),
          precioUnitario: parseFloat(nuevoInsumo.precioUnitario),
          stockActual: parseFloat(nuevoInsumo.stockActual)
        })
      });
      if (res.ok) {
        notificar.exito("¡Insumo registrado en almacén!"); // 👈 4. Reemplazo
        setMostrarFormInsumo(false);
        setNuevoInsumo({ nombre: "", categoriaId: categorias[0]?.id || 1, precioUnitario: "", stockActual: 0 });
        cargarDatos();
      } else {
        notificar.error(`Error: ${await res.text()}`);
      }
    } catch (err) { console.error(err); }
  };

  const iniciarEdicion = (insumo) => {
    setEditandoId(insumo.id);
    setValoresEdicion({ precio: insumo.precioUnitario, stock: insumo.stockActual });
  };

  const guardarEdicion = async (id) => {
    if (valoresEdicion.precio === "" || valoresEdicion.stock === "") {
      return notificar.advertencia("Valores inválidos.");
    }
    try {
      const res = await fetch(`http://localhost:8080/api/insumos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ precio: parseFloat(valoresEdicion.precio), stock: parseFloat(valoresEdicion.stock) })
      });
      if (res.ok) {
        notificar.exito("Insumo actualizado.");
        setEditandoId(null);
        cargarDatos();
      }
    } catch (err) { console.error(err); }
  };

  // ⚡ LA MAGIA DE LA CONFIRMACIÓN PARA BORRAR INSUMOS
  const eliminarInsumo = (id) => {
    notificar.confirmacion("¿Estás seguro de eliminar este insumo?", async () => {
      try {
        const res = await fetch(`http://localhost:8080/api/insumos/${id}`, { method: 'DELETE' });
        if (res.ok) {
          notificar.exito("Insumo eliminado del catálogo.");
          cargarDatos();
        } else {
          notificar.error(await res.text());
        }
      } catch (err) { console.error(err); notificar.error("Error al eliminar."); }
    });
  };

  // --- LÓGICA DE CATEGORÍAS ---
  const handleCrearCategoria = async (e) => {
    e.preventDefault();
    if (!nuevaCategoria.nombre || !nuevaCategoria.unidad) {
      return notificar.advertencia("Completa el nombre y la unidad.");
    }
    try {
      const res = await fetch('http://localhost:8080/api/categoriasinsumo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nuevaCategoria)
      });
      if (res.ok) {
        notificar.exito("Categoría creada.");
        setNuevaCategoria({ nombre: "", unidad: "mts" });
        setMostrarFormCategoria(false);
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
        const res = await fetch(`http://localhost:8080/api/categoriasinsumo/${id}`, { method: 'DELETE' });
        if (res.ok) {
          notificar.exito("Categoría borrada limpiamente.");
          cargarDatos();
        } else {
          notificar.error(await res.text()); 
        }
      } catch (err) { console.error(err); }
    });
  };

  if (loading) return <div className="p-6 text-gray-500 font-bold">Cargando inventarios de la fábrica...</div>;

  return (
    <div className="space-y-8">
      
      {/* 🛍️ TABLA 1: PRODUCTOS TERMINADOS */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-3 mb-6">
          <span className="text-3xl">🛍️</span>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Almacén de Productos Terminados</h2>
            <p className="text-sm text-gray-500">Stock listo para despachar a clientes.</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-blue-50 text-blue-800 text-sm border-b-2 border-blue-200">
                <th className="p-4 font-bold">ID</th>
                <th className="p-4 font-bold">Producto</th>
                <th className="p-4 font-bold">Categoría</th>
                <th className="p-4 font-bold text-right">Stock Disponible</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {productos.map((prod) => (
                <tr key={prod.id} className="hover:bg-gray-50 transition-colors">
                  <td className="p-4 text-gray-400 font-mono text-sm">#{prod.id}</td>
                  <td className="p-4 font-bold text-gray-800">{prod.nombre}</td>
                  <td className="p-4"><span className="bg-purple-100 text-purple-700 px-2 py-1 rounded text-xs font-bold uppercase">{prod.categoria}</span></td>
                  <td className="p-4 text-right"><span className={`px-4 py-1.5 rounded-lg text-sm font-black ${prod.stockActual > 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{prod.stockActual} uds</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* 📦 TABLA 2: MATERIA PRIMA */}
        <div className="xl:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-fit">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
              <span className="text-3xl">📦</span>
              <div>
                <h2 className="text-xl font-bold text-gray-800">Materia Prima</h2>
                <p className="text-sm text-gray-500">Insumos disponibles.</p>
              </div>
            </div>
            <button onClick={() => setMostrarFormInsumo(!mostrarFormInsumo)} className={`${mostrarFormInsumo ? 'bg-gray-500' : 'bg-blue-600'} hover:opacity-90 text-white px-4 py-2 rounded-lg font-bold text-sm`}>
              {mostrarFormInsumo ? "Cancelar" : "+ Nuevo Insumo"}
            </button>
          </div>

          {mostrarFormInsumo && (
            <form onSubmit={handleAgregarInsumo} className="mb-6 bg-blue-50 p-4 rounded-lg border border-blue-100 grid grid-cols-6 gap-4 items-end">
              <div className="col-span-2">
                <label className="block text-xs font-bold text-gray-600 mb-1">Nombre Insumo</label>
                <input type="text" className="w-full p-2 border rounded" required value={nuevoInsumo.nombre} onChange={e => setNuevoInsumo({...nuevoInsumo, nombre: e.target.value})} placeholder="Ej. Tela Percel" />
              </div>
              <div className="col-span-1">
                <label className="block text-xs font-bold text-gray-600 mb-1">Categoría</label>
                <select className="w-full p-2 border rounded font-bold text-blue-700" value={nuevoInsumo.categoriaId} onChange={e => setNuevoInsumo({...nuevoInsumo, categoriaId: e.target.value})}>
                  {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre} ({c.unidad})</option>)}
                </select>
              </div>
              <div className="col-span-1">
                <label className="block text-xs font-bold text-gray-600 mb-1">Costo Unit.</label>
                <input type="number" step="0.01" required className="w-full p-2 border rounded" value={nuevoInsumo.precioUnitario} onChange={e => setNuevoInsumo({...nuevoInsumo, precioUnitario: e.target.value})} />
              </div>
              <div className="col-span-1">
                <label className="block text-xs font-bold text-gray-600 mb-1">Stock</label>
                <input type="number" step="0.1" required className="w-full p-2 border rounded" value={nuevoInsumo.stockActual} onChange={e => setNuevoInsumo({...nuevoInsumo, stockActual: e.target.value})} />
              </div>
              <div className="col-span-1">
                <button type="submit" className="w-full bg-blue-600 text-white p-2 rounded font-bold hover:bg-blue-700">Guardar</button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-600 text-[11px] uppercase tracking-wider border-b border-gray-200">
                  <th className="p-3 font-bold">Insumo</th>
                  <th className="p-3 font-bold text-center">Stock</th>
                  <th className="p-3 font-bold text-center">Costo x Unidad</th>
                  <th className="p-3 font-bold text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {insumos.map((insumo) => (
                  <tr key={insumo.id} className="hover:bg-gray-50">
                    <td className="p-3">
                      <p className="font-bold text-gray-800">{insumo.nombre}</p>
                      <p className="text-xs text-blue-500 font-semibold">{insumo.unidad}</p>
                    </td>
                    <td className="p-3 text-center">
                      {editandoId === insumo.id ? (
                        <input type="number" step="0.1" value={valoresEdicion.stock} onChange={(e) => setValoresEdicion({...valoresEdicion, stock: e.target.value})} className="w-20 px-2 py-1 text-center font-bold text-red-600 border border-blue-400 rounded outline-none" />
                      ) : (
                        <span className={`px-2 py-1 rounded text-xs font-bold ${insumo.stockActual <= (insumo.stockMinimo || 5) ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>
                          {insumo.stockActual} {insumo.unidad}
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      {editandoId === insumo.id ? (
                        <input type="number" step="0.01" value={valoresEdicion.precio} onChange={(e) => setValoresEdicion({...valoresEdicion, precio: e.target.value})} className="w-20 px-2 py-1 text-center font-bold text-gray-800 border border-blue-400 rounded outline-none" />
                      ) : (
                        <span className="font-bold text-gray-800">{insumo.precioUnitario?.toFixed(2)} Bs</span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      {editandoId === insumo.id ? (
                        <div className="flex justify-end gap-1">
                          <button onClick={() => guardarEdicion(insumo.id)} className="bg-green-500 text-white px-2 py-1 rounded text-xs font-bold">✓</button>
                          <button onClick={() => setEditandoId(null)} className="bg-gray-200 px-2 py-1 rounded text-xs font-bold">X</button>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-3">
                          <button onClick={() => iniciarEdicion(insumo)} className="text-blue-600 font-bold text-xs">✏️</button>
                          <button onClick={() => eliminarInsumo(insumo.id)} className="text-red-500 font-bold text-xs">🗑️</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 🗂️ TABLA 3: CATEGORÍAS Y UNIDADES */}
        <div className="col-span-1 bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-fit">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-800">🗂️ Categorías y Unidades</h2>
            <button onClick={() => setMostrarFormCategoria(!mostrarFormCategoria)} className="bg-gray-100 hover:bg-gray-200 text-gray-600 px-3 py-1.5 rounded-lg font-bold text-xs">
              {mostrarFormCategoria ? "Cancelar" : "+ Agregar"}
            </button>
          </div>

          {mostrarFormCategoria && (
            <form onSubmit={handleCrearCategoria} className="mb-4 bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="mb-3">
                <label className="block text-xs font-bold text-gray-600 mb-1">Nombre (Ej. Botones)</label>
                <input type="text" required value={nuevaCategoria.nombre} onChange={e => setNuevaCategoria({...nuevaCategoria, nombre: e.target.value})} className="w-full p-2 border rounded" />
              </div>
              <div className="mb-4">
                <label className="block text-xs font-bold text-gray-600 mb-1">Unidad Medida (Ej. ud)</label>
                <input type="text" required value={nuevaCategoria.unidad} onChange={e => setNuevaCategoria({...nuevaCategoria, unidad: e.target.value})} className="w-full p-2 border rounded font-mono text-blue-600" />
              </div>
              <button type="submit" className="w-full bg-gray-800 text-white p-2 rounded font-bold hover:bg-black">Guardar Categoría</button>
            </form>
          )}

          <div className="overflow-hidden border border-gray-100 rounded-lg">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="p-3 text-[11px] font-bold text-gray-500 uppercase">Categoría</th>
                  <th className="p-3 text-[11px] font-bold text-gray-500 uppercase text-center">Unidad</th>
                  <th className="p-3 text-[11px] font-bold text-gray-500 uppercase text-right">Borrar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {categorias.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="p-3 font-bold text-sm text-gray-800">{c.nombre}</td>
                    <td className="p-3 text-center"><span className="text-xs font-mono bg-blue-100 text-blue-700 px-2 py-0.5 rounded">{c.unidad}</span></td>
                    <td className="p-3 text-right">
                      <button onClick={() => eliminarCategoria(c.id)} className="text-gray-300 hover:text-red-500 text-lg">×</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}