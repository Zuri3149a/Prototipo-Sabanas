import React, { useState, useEffect } from 'react';
import { notificar } from '../utils/notificaciones';

export default function GestionEmpleados() {
  const [empleados, setEmpleados] = useState([]);
  const [costoMinuto, setCostoMinuto] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mostrarForm, setMostrarForm] = useState(false);
  
  const [nuevo, setNuevo] = useState({ nombre: '', rol: 'Costurero/a', salarioMensual: '', horasDia: 8 });

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [resEmp, resCosto] = await Promise.all([
        fetch('http://localhost:8080/api/trabajadores'),
        fetch('http://localhost:8080/api/trabajadores/costo-mo-minuto')
      ]);
      if (resEmp.ok) setEmpleados(await resEmp.json());
      if (resCosto.ok) setCostoMinuto((await resCosto.json()).costoPorMinuto);
    } catch (err) {
      notificar.error("Error al cargar la nómina.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargarDatos(); }, []);

  const handleCrear = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:8080/api/trabajadores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...nuevo,
          salarioMensual: parseFloat(nuevo.salarioMensual),
          horasDia: parseFloat(nuevo.horasDia),
          activo: true
        })
      });
      if (res.ok) {
        notificar.exito("Trabajador registrado en planilla.");
        setMostrarForm(false);
        setNuevo({ nombre: '', rol: 'Costurero/a', salarioMensual: '', horasDia: 8 });
        cargarDatos();
      } else notificar.error(await res.text());
    } catch (err) { notificar.error("Error al registrar."); }
  };

  const eliminarEmpleado = (id) => {
    notificar.confirmacion("¿Despedir permanentemente a este trabajador del sistema?", async () => {
      try {
        const res = await fetch(`http://localhost:8080/api/trabajadores/${id}`, { method: 'DELETE' });
        if (res.ok) { notificar.exito("Trabajador eliminado."); cargarDatos(); }
      } catch (err) { notificar.error("Error al eliminar."); }
    });
  };

  const toggleActivo = async (empleado) => {
    try {
      const res = await fetch(`http://localhost:8080/api/trabajadores/${empleado.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...empleado, activo: !empleado.activo })
      });
      if (res.ok) {
        notificar.info(`Estado de ${empleado.nombre} actualizado.`);
        cargarDatos();
      }
    } catch (err) { notificar.error("Error al actualizar estado."); }
  };

  if (loading) return <div className="p-4 text-gray-500 font-bold">Calculando matriz laboral...</div>;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
      
      {/* Cabecera y Métrica Principal */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">👥 Nómina y Mano de Obra</h2>
          <p className="text-sm text-gray-500">Gestión de personal y cálculo de costo operativo.</p>
        </div>
        
        {/* Este es el indicador en tiempo real de cuánto cuesta la fábrica */}
        <div className="bg-blue-50 border-2 border-blue-200 p-3 rounded-lg text-center min-w-[200px]">
          <span className="block text-xs font-bold text-blue-800 uppercase tracking-wider">Costo Mano de Obra Mín.</span>
          <span className="text-2xl font-black text-blue-600">{costoMinuto.toFixed(4)} Bs/min</span>
        </div>
      </div>

      {/* Botón Nuevo */}
      <button 
        onClick={() => setMostrarForm(!mostrarForm)} 
        className={`mb-4 px-4 py-2 rounded-lg font-bold text-white shadow-sm transition-colors ${mostrarForm ? 'bg-gray-500' : 'bg-blue-600 hover:bg-blue-700'}`}
      >
        {mostrarForm ? 'Cancelar' : '+ Contratar / Agregar Personal'}
      </button>

      {/* Formulario */}
      {mostrarForm && (
        <form onSubmit={handleCrear} className="bg-gray-50 p-5 rounded-lg border border-gray-200 mb-6 grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-gray-600 mb-1">Nombre Completo</label>
            <input type="text" required value={nuevo.nombre} onChange={e => setNuevo({...nuevo, nombre: e.target.value})} className="w-full border p-2 rounded outline-none focus:border-blue-400" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">Rol</label>
            <select value={nuevo.rol} onChange={e => setNuevo({...nuevo, rol: e.target.value})} className="w-full border p-2 rounded outline-none bg-white">
              <option value="Costurero/a">Costurero/a</option>
              <option value="Cortador/a">Cortador/a</option>
              <option value="Empacador/a">Empacador/a</option>
              <option value="Supervisor/a">Supervisor/a</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">Sueldo Mensual (Bs)</label>
            <input type="number" required min="1" value={nuevo.salarioMensual} onChange={e => setNuevo({...nuevo, salarioMensual: e.target.value})} className="w-full border p-2 rounded font-bold text-green-700" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">Horas / Día</label>
            <input type="number" required min="1" max="24" value={nuevo.horasDia} onChange={e => setNuevo({...nuevo, horasDia: e.target.value})} className="w-full border p-2 rounded font-bold text-gray-700" />
          </div>
          <div className="md:col-span-5 text-right">
            <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded font-bold shadow hover:bg-blue-700">Registrar Trabajador</button>
          </div>
        </form>
      )}

      {/* Tabla de Empleados */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider border-b-2">
              <th className="p-3">Trabajador</th>
              <th className="p-3">Rol</th>
              <th className="p-3">Sueldo (Bs)</th>
              <th className="p-3">Jornada</th>
              <th className="p-3 text-center">Estado</th>
              <th className="p-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {empleados.map(emp => (
              <tr key={emp.id} className={`hover:bg-gray-50 transition-colors ${!emp.activo ? 'opacity-50 grayscale' : ''}`}>
                <td className="p-3 font-bold text-gray-800">{emp.nombre}</td>
                <td className="p-3 text-sm text-gray-600">{emp.rol}</td>
                <td className="p-3 font-black text-green-700">{emp.salarioMensual.toFixed(2)}</td>
                <td className="p-3 text-sm text-gray-600">{emp.horasDia} hrs/día</td>
                <td className="p-3 text-center">
                  <button 
                    onClick={() => toggleActivo(emp)}
                    className={`px-3 py-1 rounded text-xs font-bold transition-colors ${emp.activo ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-red-100 text-red-700 hover:bg-red-200'}`}
                  >
                    {emp.activo ? 'Activo' : 'Suspendido'}
                  </button>
                </td>
                <td className="p-3 text-right">
                  <button onClick={() => eliminarEmpleado(emp.id)} className="text-gray-300 hover:text-red-500 font-bold transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </td>
              </tr>
            ))}
            {empleados.length === 0 && <tr><td colSpan="6" className="p-6 text-center text-gray-400 font-bold italic">No hay personal registrado en la matriz.</td></tr>}
          </tbody>
        </table>
      </div>

    </div>
  );
}