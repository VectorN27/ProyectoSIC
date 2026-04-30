import { useState } from 'react';
import { supabase } from '../lib/supbaseClient';
import { UserPlus, Mail, ShieldCheck, ArrowRight, User } from 'lucide-react';

const NuevoInspector = () => {
  const [email, setEmail] = useState('');
  const [nombre, setNombre] = useState('');
  const [loading, setLoading] = useState(false);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password: 'Inspector2026*', 
      options: {
        emailRedirectTo: window.location.origin + '/confirmacion',
        data: { full_name: nombre }
      }
    });

    if (error) setMensaje({ tipo: 'error', texto: error.message });
    else {
      setMensaje({ tipo: 'exito', texto: 'INVITACIÓN ENVIADA. EL FUNCIONARIO DEBE CONFIRMAR SU CORREO.' });
      setEmail(''); setNombre('');
    }
    setLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in zoom-in duration-500">
      <div className="bg-white rounded-[2rem] shadow-2xl overflow-hidden border border-slate-200 flex flex-col md:flex-row">
        {/* Lado Decorativo */}
        <div className="md:w-1/3 bg-[#121212] p-10 text-white flex flex-col justify-center items-center text-center">
          <div className="w-20 h-20 bg-red-600 rounded-2xl flex items-center justify-center shadow-lg shadow-red-900/40 mb-6">
            <UserPlus size={40} />
          </div>
          <h2 className="text-2xl font-black uppercase tracking-tighter leading-none mb-4">Registro de <span className="text-red-600">Personal</span></h2>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest leading-relaxed">Incorporación de nuevos inspectores al sistema de control estatal.</p>
        </div>

        {/* Lado Formulario */}
        <form onSubmit={handleRegister} className="flex-1 p-12 space-y-6 bg-white">
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[2px] ml-1">Nombre Completo del Funcionario</label>
              <div className="relative group">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-red-600 transition-colors" size={20} />
                <input 
                  type="text" required value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-12 py-4 rounded-2xl outline-none focus:border-red-600/50 focus:ring-4 focus:ring-red-600/5 transition-all font-bold text-[#121212]"
                  placeholder="Ej. Pedro Pérez"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[2px] ml-1">Correo Electrónico Institucional</label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-red-600 transition-colors" size={20} />
                <input 
                  type="email" required value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-12 py-4 rounded-2xl outline-none focus:border-red-600/50 focus:ring-4 focus:ring-red-600/5 transition-all font-bold text-[#121212]"
                  placeholder="inspector@guarico.gob.ve"
                />
              </div>
            </div>
          </div>

          <button 
            disabled={loading}
            className="w-full bg-[#121212] hover:bg-black text-white font-black py-5 rounded-2xl shadow-xl transition-all flex items-center justify-center gap-3 group active:scale-95 disabled:opacity-50"
          >
            {loading ? 'PROCESANDO...' : 'GENERAR CREDENCIALES'}
            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform text-red-600" />
          </button>

          {mensaje.texto && (
            <div className={`p-4 rounded-xl text-center text-[10px] font-black uppercase tracking-widest border ${mensaje.tipo === 'exito' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-red-50 text-red-700 border-red-100'}`}>
              {mensaje.texto}
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default NuevoInspector;