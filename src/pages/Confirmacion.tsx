import { useEffect, useState } from 'react';
import { supabase } from '../lib/supbaseClient';
import { CheckCircle, ArrowRight, ShieldCheck, XCircle, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Confirmacion = () => {
  const navigate = useNavigate();
  const [verificando, setVerificando] = useState(true);
  const [errorVerificacion, setErrorVerificacion] = useState<string | null>(null);

  useEffect(() => {
    const verificarTokenOculto = async () => {
      try {
        // 1. Extraemos los parámetros que Supabase inyecta en la URL del correo
        const queryParams = new URLSearchParams(window.location.search);
        const tokenHash = queryParams.get('token_hash');
        const type = queryParams.get('type') || 'signup'; // por defecto es signup

        // 2. Si venimos del flujo del correo con un token válido
        if (tokenHash) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: type as any,
          });

          if (error) throw error;
        }
        
        // Si no hay tokenHash, asumimos que entró de forma directa o ya se verificó
      } catch (error: any) {
        console.error("Error en verificación server-side:", error.message);
        setErrorVerificacion(error.message);
      } finally {
        setVerificando(false);
      }
    };

    verificarTokenOculto();
  }, []);

  // PANTALLA DE ESPERA MIENTRAS SE HABLA CON SUPABASE
  if (verificando) {
    return (
      <div className="min-h-screen bg-[#f4f4f5] flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-slate-200 border-t-red-600 rounded-full animate-spin mx-auto"></div>
          <p className="text-xs font-black uppercase tracking-widest text-slate-400 animate-pulse">Sincronizando verificación con la Jefatura...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f4f5] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-[2rem] shadow-2xl p-10 text-center border border-slate-200 animate-in zoom-in duration-500 relative overflow-hidden">
        
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-red-600/5 rounded-full blur-2xl"></div>
        
        <div className="flex justify-center mb-6 relative z-10">
          <div className="relative">
            {errorVerificacion ? (
              <div className="w-24 h-24 bg-red-100 rounded-3xl flex items-center justify-center shadow-xl shadow-red-900/10">
                <XCircle size={48} className="text-red-600" />
              </div>
            ) : (
              <>
                <div className="w-24 h-24 bg-gradient-to-br from-[#121212] to-slate-800 rounded-3xl flex items-center justify-center shadow-xl shadow-black/10 transform rotate-3">
                  <ShieldCheck size={48} className="text-white transform -rotate-3" />
                </div>
                <div className="absolute -bottom-2 -right-2 bg-green-500 text-white rounded-full p-1.5 border-4 border-white shadow-sm">
                  <CheckCircle size={20} />
                </div>
              </>
            )}
          </div>
        </div>

        <div className="relative z-10">
          <h1 className="text-3xl font-black text-[#121212] tracking-tighter uppercase mb-2">
            {errorVerificacion ? 'Error de' : 'Acceso'} <span className="text-red-600">{errorVerificacion ? 'Enlace' : 'Verificado'}</span>
          </h1>
          
          <p className="text-slate-500 font-medium leading-relaxed mb-8 text-sm">
            {errorVerificacion 
              ? `El token de confirmación expiró o ya fue utilizado: ${errorVerificacion}. Solicite un nuevo acceso.`
              : 'Tus credenciales han sido confirmadas exitosamente en la base de datos. Ya puedes iniciar sesión en la plataforma operativa de misiones.'
            }
          </p>

          <button 
            onClick={() => navigate('/')}
            className="w-full bg-[#121212] hover:bg-red-600 text-white font-black text-[10px] uppercase tracking-widest py-4 rounded-xl transition-all shadow-lg hover:shadow-red-600/20 flex items-center justify-center gap-3 group"
          >
            {errorVerificacion ? 'Volver al Inicio' : 'Ir al Portal de Ingreso'}
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Confirmacion;