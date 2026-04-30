import { CheckCircle, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Confirmacion = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-10 text-center border border-slate-100">
        
        {/* Icono de éxito animado */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
            <CheckCircle size={48} />
          </div>
        </div>

        <h1 className="text-2xl font-bold text-slate-800 mb-2">
          ¡Cuenta Confirmada!
        </h1>
        
        <p className="text-slate-600 mb-8">
          Tu correo ha sido verificado exitosamente. Ya puedes acceder al sistema de inspecciones con tus credenciales.
        </p>

        <button 
          onClick={() => navigate('/')}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 group"
        >
          Ir al Inicio de Sesión
          <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  );
};

export default Confirmacion;