import { CheckCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Confirmacion = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#f4f4f5] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-[2rem] shadow-2xl p-10 text-center border border-slate-200 animate-in zoom-in duration-500 relative overflow-hidden">
        
        {/* Decoración de fondo */}
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-red-600/5 rounded-full blur-2xl"></div>
        
        {/* Icono animado corporativo */}
        <div className="flex justify-center mb-6 relative z-10">
          <div className="relative">
            <div className="w-24 h-24 bg-gradient-to-br from-[#121212] to-slate-800 rounded-3xl flex items-center justify-center shadow-xl shadow-black/10 transform rotate-3">
              <ShieldCheck size={48} className="text-white transform -rotate-3" />
            </div>
            <div className="absolute -bottom-2 -right-2 bg-green-500 text-white rounded-full p-1.5 border-4 border-white shadow-sm">
              <CheckCircle size={20} />
            </div>
          </div>
        </div>

        <div className="relative z-10">
          <h1 className="text-3xl font-black text-[#121212] tracking-tighter uppercase mb-2">
            Acceso <span className="text-red-600">Verificado</span>
          </h1>
          
          <p className="text-slate-500 font-medium leading-relaxed mb-8 text-sm">
            Tus credenciales han sido confirmadas exitosamente. Ya puedes iniciar sesión en la plataforma operativa de inspecciones.
          </p>

          <button 
            onClick={() => navigate('/')}
            className="w-full bg-[#121212] hover:bg-red-600 text-white font-black text-[10px] uppercase tracking-widest py-4 rounded-xl transition-all shadow-lg hover:shadow-red-600/20 flex items-center justify-center gap-3 group"
          >
            Ir al Portal de Ingreso
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Confirmacion;