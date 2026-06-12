import React from 'react';
import toast from 'react-hot-toast';

export const notificar = {
  exito: (mensaje) => {
    toast.success(mensaje, {
      duration: 3000,
      style: { background: '#10B981', color: '#fff', fontWeight: 'bold', borderRadius: '10px' },
      iconTheme: { primary: '#fff', secondary: '#10B981' }
    });
  },
  
  error: (mensaje) => {
    toast.error(mensaje, {
      duration: 4500,
      style: { background: '#EF4444', color: '#fff', fontWeight: 'bold', borderRadius: '10px' },
      iconTheme: { primary: '#fff', secondary: '#EF4444' }
    });
  },
  
  info: (mensaje) => {
    toast(mensaje, {
      icon: 'ℹ️',
      duration: 3000,
      style: { background: '#3B82F6', color: '#fff', fontWeight: 'bold', borderRadius: '10px' }
    });
  },

  advertencia: (mensaje) => {
    toast(mensaje, {
      icon: '⚠️',
      duration: 4000,
      style: { background: '#F59E0B', color: '#fff', fontWeight: 'bold', borderRadius: '10px' }
    });
  },

  // ⚡ NUEVO: Toast interactivo para reemplazar el aburrido window.confirm()
  confirmacion: (mensaje, accionConfirmar) => {
    toast((t) => (
      <div className="flex flex-col gap-3 min-w-[250px]">
        <span className="font-bold text-gray-800 text-center">{mensaje}</span>
        <div className="flex gap-2 justify-center mt-2">
          <button
            onClick={() => toast.dismiss(t.id)}
            className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg font-bold text-sm transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={() => {
              accionConfirmar(); // Ejecuta la función de borrado
              toast.dismiss(t.id); // Cierra el toast
            }}
            className="px-4 py-1.5 bg-red-500 hover:bg-red-600 text-white rounded-lg font-bold text-sm shadow-md transition-colors"
          >
            Sí, eliminar
          </button>
        </div>
      </div>
    ), {
      duration: Infinity, // Infinito para que espere la respuesta del usuario
      style: { border: '2px solid #FCA5A5', padding: '16px', borderRadius: '12px' }
    });
  }
};