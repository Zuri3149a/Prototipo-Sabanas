import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast'; // 👈 1. Importado con 'T' mayúscula
import StockInsumos from './components/StockInsumos';
import ProduccionOrdenes from './components/ProduccionOrdenes';
import VentasCobros from './components/VentasCobros';
import PedidosClientes from './components/PedidosClientes';
import DashboardPG from './components/DashboardPG'; 
import ProduccionReceta from './components/ProduccionReceta';
import GestionEmpleados from './components/GestionEmpleados'; // Importamos el nuevo componente

function App() {
  const [vistaActual, setVistaActual] = useState('dashboard');

  return (
    <div className="min-h-screen bg-gray-100 flex relative">
      
      {/* 👈 2. EL MOTOR DE NOTIFICACIONES VA AQUÍ, ARRIBA DE TODO */}
      <Toaster position="top-right" reverseOrder={false} />

      {/* Sidebar de Navegación */}
      <aside className="w-64 bg-slate-800 text-white p-6">
        <h1 className="text-2xl font-bold mb-8">Sistema Costos</h1>
        <nav className="space-y-4">
          <button 
            onClick={() => setVistaActual('dashboard')}
            className={`w-full text-left block hover:text-blue-400 transition-colors ${vistaActual === 'dashboard' ? 'text-blue-400 font-bold' : ''}`}
          >
            📊 DASHBOARD
          </button>
          <button 
            onClick={() => setVistaActual('ventas')}
            className={`w-full text-left block hover:text-blue-400 transition-colors ${vistaActual === 'ventas' ? 'text-blue-400 font-bold' : ''}`}
          >
            💰 VENTAS
          </button>
          <button 
            onClick={() => setVistaActual('stock')}
            className={`w-full text-left block hover:text-blue-400 transition-colors ${vistaActual === 'stock' ? 'text-blue-400 font-bold' : ''}`}
          >
            📦 INVETARIO
          </button>
          <button 
            onClick={() => setVistaActual('produccion')}
            className={`w-full text-left block hover:text-blue-400 transition-colors ${vistaActual === 'produccion' ? 'text-blue-400 font-bold' : ''}`}
          >
            ⚙️ PRODUCCIÓN
          </button>
          <button 
            onClick={() => setVistaActual('receta')}
            className={`w-full text-left block hover:text-blue-400 transition-colors ${vistaActual === 'receta' ? 'text-blue-400 font-bold' : ''}`}
          >
            📄 RECETA
          </button>
          <button 
            onClick={() => setVistaActual('pedidos')}
            className={`w-full text-left block hover:text-blue-400 transition-colors ${vistaActual === 'pedidos' ? 'text-blue-400 font-bold' : ''}`}
          >
            🛒 Pedidos de Clientes
          </button>
        </nav>
      </aside>

      {/* Contenido Principal */}
      <main className="flex-1 p-8 h-screen overflow-y-auto">
        
        {vistaActual === 'dashboard' && <DashboardPG />}
        {vistaActual === 'stock' && <StockInsumos />}
        
        {vistaActual === 'produccion' && (
          <div className="space-y-10">
            <ProduccionOrdenes />
            <hr className="border-gray-300 border-dashed"/>
            <GestionEmpleados /> {/* NUEVO COMPONENTE DE GESTIÓN DE EMPLEADOS */}
          </div>
        )}

        {vistaActual === 'ventas' && <VentasCobros />}
        {vistaActual === 'receta' && <ProduccionReceta />}
        {vistaActual === 'pedidos' && <PedidosClientes />}
        
      </main>
    </div>
  );
}

// 👈 3. Solo un export al final, limpio y ordenado
export default App;