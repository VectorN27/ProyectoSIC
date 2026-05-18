import { useEffect, useState } from 'react';
import { supabase } from '../lib/supbaseClient';
import { User, Mail, Shield, Key, Save, Edit3, X, CheckCircle, ShieldCheck } from 'lucide-react';

const Perfil = () => {
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [editando, setEditando] = useState(false);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });

  // Datos del usuario
  const [email, setEmail] = useState('');
  const [rol, setRol] = useState('');
  const [nombre, setNombre] = useState('');
  const [nombreOriginal, setNombreOriginal] = useState('');

  useEffect(() => {
    cargarPerfil();
  }, []);

  const cargarPerfil = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    setEmail(session.user.email || '');

    const { data: perfil } = await supabase
      .from('perfiles')
      .select('nombre_completo, rol')
      .eq('id', session.user.id)
      .single();

    if (perfil) {
      setNombre(perfil.nombre_completo);
      setNombreOriginal(perfil.nombre_completo);
      setRol(perfil.rol);
    }
    setLoading(false);
  };

  const handleGuardar = async () => {
    if (!nombre.trim()) {
      mostrarMensaje('error', 'El nombre no puede estar vacío.');
      return;
    }

    setGuardando(true);
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session) {
      const { error } = await supabase
        .from('perfiles')
        .update({ nombre_completo: nombre })
        .eq('id', session.user.id);

      if (error) {
        mostrarMensaje('error', 'Error al actualizar el perfil.');
      } else {
        setNombreOriginal(nombre);
        setEditando(false);
        mostrarMensaje('exito', 'Perfil actualizado correctamente.');
      }
    }
    setGuardando(false);
  };

  const cancelarEdicion = () => {
    setNombre(nombreOriginal);
    setEditando(false);
  };

  const handleRestablecerClave = async () => {
    if (!window.confirm('¿Deseas recibir un correo para cambiar tu contraseña actual?')) return;
    
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/cambiar-clave',
    });

    if (error) mostrarMensaje('error', error.message);
    else mostrarMensaje('exito', 'Se ha enviado un enlace a tu correo institucional.');
  };

  const mostrarMensaje = (tipo: string, texto: string) => {
    setMensaje({ tipo, texto });
    setTimeout(() => setMensaje({ tipo: '', texto: '' }), 5000);
  };

  if (loading) return (
    <div className="flex justify-center items-center h-64 text-slate-400">
      <div className="w-8 h-8 border-4 border-slate-200 border-t-red-600 rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in duration-700 space-y-8">
      
      <header className="mb-8">
        <h1 className="text-4xl font-black text-[#121212] tracking-tighter uppercase">Mi <span className="text-red-600">Cuenta</span></h1>
        <p className="text-slate-500 font-bold text-[10px] tracking-[3px] uppercase">Configuración de Credenciales</p>
      </header>

      <div className="bg-white rounded-[2rem] shadow-xl border border-slate-200 overflow-hidden">
        
        {/* CABECERA DEL PERFIL (Cover) */}
        <div className="h-32 bg-gradient-to-r from-[#121212] via-slate-800 to-[#121212] relative">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white to-transparent"></div>
        </div>

        <div className="px-8 pb-8 md:px-12 md:pb-12 relative">
          
          {/* AVATAR FLOTANTE */}
          <div className="flex justify-between items-end -mt-16 mb-8 relative z-10">
            <div className="w-32 h-32 bg-white rounded-3xl p-2 shadow-2xl">
              <div className="w-full h-full bg-[#121212] rounded-2xl flex items-center justify-center text-5xl font-black text-white shadow-inner border border-white/10">
                {nombre.charAt(0).toUpperCase()}
              </div>
            </div>
            
            <div className="hidden md:flex gap-3">
              <span className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 border shadow-sm ${
                rol === 'inspector_jefe' 
                  ? 'bg-red-50 text-red-600 border-red-200' 
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}>
                {rol === 'inspector_jefe' ? <ShieldCheck size={16} /> : <Shield size={16} />}
                {rol === 'inspector_jefe' ? 'Jefatura de Inspección' : 'Inspector Operativo'}
              </span>
            </div>
          </div>

          {mensaje.texto && (
            <div className={`mb-6 p-4 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 animate-in slide-in-from-top-2 border ${
              mensaje.tipo === 'exito' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'
            }`}>
              <CheckCircle size={14} /> {mensaje.texto}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            
            {/* COLUMNA 1: DATOS PERSONALES */}
            <div className="space-y-6">
              <h3 className="text-sm font-black text-[#121212] uppercase tracking-widest border-b border-slate-100 pb-3 flex items-center gap-2">
                <User size={16} className="text-red-600" /> Información Personal
              </h3>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-[2px] ml-1">Nombre Completo</label>
                  {editando ? (
                    <input 
                      type="text" value={nombre} onChange={(e) => setNombre(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-xl outline-none focus:border-red-600/50 focus:ring-2 focus:ring-red-600/10 transition-all font-bold text-sm text-[#121212]"
                    />
                  ) : (
                    <div className="w-full bg-slate-50/50 border border-slate-100 px-4 py-3 rounded-xl font-bold text-sm text-[#121212]">
                      {nombre}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-[2px] ml-1">Correo Institucional (Solo Lectura)</label>
                  <div className="w-full bg-slate-100 border border-slate-200 px-4 py-3 rounded-xl font-bold text-sm text-slate-500 flex items-center gap-2 cursor-not-allowed">
                    <Mail size={14} /> {email}
                  </div>
                </div>
              </div>

              {/* BOTONES DE EDICIÓN */}
              <div className="pt-2">
                {editando ? (
                  <div className="flex gap-3">
                    <button onClick={handleGuardar} disabled={guardando} className="flex-1 bg-green-600 hover:bg-green-500 text-white font-black text-[10px] uppercase tracking-widest py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-2">
                      <Save size={14} /> {guardando ? 'Guardando...' : 'Guardar Cambios'}
                    </button>
                    <button onClick={cancelarEdicion} disabled={guardando} className="px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black text-[10px] uppercase tracking-widest rounded-xl transition-all flex items-center justify-center">
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setEditando(true)} className="w-full bg-[#121212] hover:bg-black text-white font-black text-[10px] uppercase tracking-widest py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-2">
                    <Edit3 size={14} /> Editar Nombre
                  </button>
                )}
              </div>
            </div>

            {/* COLUMNA 2: SEGURIDAD */}
            <div className="space-y-6">
              <h3 className="text-sm font-black text-[#121212] uppercase tracking-widest border-b border-slate-100 pb-3 flex items-center gap-2">
                <Key size={16} className="text-red-600" /> Seguridad de la Cuenta
              </h3>

              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4">
                <div>
                  <h4 className="text-xs font-black text-[#121212] uppercase tracking-wide">Contraseña de Acceso</h4>
                  <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                    Por motivos de seguridad, la actualización de contraseñas se realiza mediante un enlace seguro enviado a su correo electrónico.
                  </p>
                </div>
                
                <button 
                  onClick={handleRestablecerClave}
                  className="w-full bg-white border-2 border-[#121212] hover:bg-[#121212] hover:text-white text-[#121212] font-black text-[10px] uppercase tracking-widest py-3 rounded-xl transition-all flex items-center justify-center gap-2 group"
                >
                  <Key size={14} className="group-hover:rotate-45 transition-transform" />
                  Solicitar Cambio de Clave
                </button>
              </div>

              {/* Rango (Solo visible en móviles, en desktop está arriba) */}
              <div className="md:hidden bg-slate-50 p-6 rounded-2xl border border-slate-200">
                <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Nivel de Acceso</h4>
                <p className="font-black text-[#121212] uppercase text-sm flex items-center gap-2">
                  <ShieldCheck size={16} className="text-red-600" /> 
                  {rol === 'inspector_jefe' ? 'Jefatura de Inspección' : 'Inspector Operativo'}
                </p>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Perfil;