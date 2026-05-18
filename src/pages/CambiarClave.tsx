import React, { useState } from 'react';
import { supabase } from '../lib/supbaseClient';
import { useNavigate } from 'react-router-dom';
import { Key, ArrowRight, CheckCircle, Eye, EyeOff } from 'lucide-react';

const CambiarClave = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [verPassword, setVerPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });
  const navigate = useNavigate();

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 6) {
      setMensaje({ tipo: 'error', texto: 'La contraseña debe tener al menos 6 caracteres.' });
      return;
    }

    if (password !== confirmPassword) {
      setMensaje({ tipo: 'error', texto: 'Las contraseñas no coinciden.' });
      return;
    }

    setLoading(true);
    setMensaje({ tipo: '', texto: '' });

    // Actualizamos la contraseña del usuario actualmente autenticado por el token del enlace
    const { error } = await supabase.auth.updateUser({ password: password });

    if (error) {
      setMensaje({ tipo: 'error', texto: error.message });
    } else {
      setMensaje({ tipo: 'exito', texto: 'Contraseña actualizada con éxito. Redirigiendo...' });
      setTimeout(() => {
        navigate('/');
      }, 3000);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#f4f4f5] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-[2rem] shadow-2xl p-10 border border-slate-200 animate-in zoom-in duration-500 relative overflow-hidden">
        
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-red-600/5 rounded-full blur-2xl"></div>
        
        <div className="flex justify-center mb-6">
          <div className="w-24 h-24 bg-gradient-to-br from-[#121212] to-slate-800 rounded-3xl flex items-center justify-center shadow-xl shadow-black/10">
            <Key size={40} className="text-white" />
          </div>
        </div>

        <h1 className="text-3xl font-black text-[#121212] tracking-tighter uppercase text-center mb-2">
          Nueva <span className="text-red-600">Contraseña</span>
        </h1>
        <p className="text-slate-500 font-medium text-center text-xs mb-8 uppercase tracking-wide">
          Establezca sus nuevas credenciales de acceso
        </p>

        <form onSubmit={handleUpdatePassword} className="space-y-5">
          
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-[2px] ml-1">Nueva Contraseña</label>
            <div className="relative">
              <input 
                type={verPassword ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 px-4 py-3.5 rounded-xl outline-none focus:border-red-600/50 focus:ring-4 focus:ring-red-600/5 transition-all font-bold text-sm text-[#121212]"
                placeholder="******"
              />
              <button type="button" onClick={() => setVerPassword(!verPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                {verPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-[2px] ml-1">Confirmar Contraseña</label>
            <input 
              type={verPassword ? "text" : "password"} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 px-4 py-3.5 rounded-xl outline-none focus:border-red-600/50 focus:ring-4 focus:ring-red-600/5 transition-all font-bold text-sm text-[#121212]"
              placeholder="******"
            />
          </div>

          <button disabled={loading} className="w-full bg-[#121212] hover:bg-red-600 text-white font-black text-[10px] uppercase tracking-widest py-4 rounded-xl transition-all shadow-lg hover:shadow-red-600/20 flex items-center justify-center gap-3 group disabled:opacity-50">
            {loading ? 'ACTUALIZANDO...' : 'ESTABLECER CONTRASEÑA'}
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </button>

          {mensaje.texto && (
            <div className={`p-3 rounded-xl text-center text-[9px] font-black uppercase tracking-widest border flex items-center justify-center gap-2 ${
              mensaje.tipo === 'exito' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'
            }`}>
              {mensaje.tipo === 'exito' && <CheckCircle size={12} />}
              {mensaje.texto}
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default CambiarClave;