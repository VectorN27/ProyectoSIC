import React, { useState } from 'react';
import { supabase } from '../lib/supbaseClient';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle, AlertCircle, ShieldQuestion } from 'lucide-react';

const RecuperarClave = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });

  const handleRecuperar = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMensaje({ tipo: '', texto: '' });

    if (!email) {
      setMensaje({ tipo: 'error', texto: 'Por favor, ingrese su correo institucional.' });
      setLoading(false);
      return;
    }

    // Supabase se encarga de verificar internamente si existe y enviar el correo
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/cambiar-clave',
    });

    if (error) {
      setMensaje({ tipo: 'error', texto: 'Ocurrió un error o el correo no es válido.' });
    } else {
      setMensaje({ tipo: 'exito', texto: 'Si el correo está registrado, hemos enviado las instrucciones de recuperación.' });
      setEmail('');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#f4f4f5] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-[2rem] shadow-2xl p-10 border border-slate-200 animate-in zoom-in duration-500 relative overflow-hidden">
        
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-red-600/5 rounded-full blur-2xl"></div>
        
        <div className="flex justify-center mb-6 relative z-10">
          <div className="w-24 h-24 bg-gradient-to-br from-[#121212] to-slate-800 rounded-3xl flex items-center justify-center shadow-xl shadow-black/10">
            <ShieldQuestion size={40} className="text-white" />
          </div>
        </div>

        <h1 className="text-3xl font-black text-[#121212] tracking-tighter uppercase text-center mb-2">
          Recuperar <span className="text-red-600">Acceso</span>
        </h1>
        <p className="text-slate-500 font-medium text-center text-xs mb-8 uppercase tracking-wide">
          Ingrese su correo para restablecer sus credenciales
        </p>

        <form onSubmit={handleRecuperar} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-[2px] ml-1">Correo Institucional</label>
            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-red-600 transition-colors" size={18} />
              <input 
                type="email" 
                required 
                value={email} 
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 pl-12 pr-4 py-3.5 rounded-xl outline-none focus:border-red-600/50 focus:ring-4 focus:ring-red-600/5 transition-all font-bold text-sm text-[#121212]"
                placeholder="inspector@sicgg.com"
              />
            </div>
          </div>

          <button 
            disabled={loading} 
            className="w-full bg-[#121212] hover:bg-red-600 text-white font-black text-[10px] uppercase tracking-widest py-4 rounded-xl transition-all shadow-lg hover:shadow-red-600/20 flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {loading ? 'PROCESANDO...' : 'ENVIAR ENLACE DE RECUPERACIÓN'}
          </button>

          {mensaje.texto && (
            <div className={`p-3 rounded-xl text-center text-[9px] font-black uppercase tracking-widest border flex items-center justify-center gap-2 ${
              mensaje.tipo === 'exito' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'
            }`}>
              {mensaje.tipo === 'exito' ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
              {mensaje.texto}
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 text-center">
            <Link to="/" className="inline-flex items-center gap-2 text-[10px] font-black text-slate-400 hover:text-[#121212] uppercase tracking-widest transition-colors">
              <ArrowLeft size={14} /> Volver al Inicio de Sesión
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RecuperarClave;