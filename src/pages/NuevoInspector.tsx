import { useState, useEffect } from 'react';
import { supabase } from '../lib/supbaseClient';
import { 
  UserPlus, Mail, ArrowRight, User, 
  Trash2, Key, Shield, Search, CheckCircle, AlertCircle 
} from 'lucide-react';

const NuevoInspector = () => {
  // Estados para el Formulario
  const [email, setEmail] = useState('');
  const [nombre, setNombre] = useState('');
  const [loading, setLoading] = useState(false);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });

  // Estados para el Directorio
  const [inspectores, setInspectores] = useState<any[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargandoLista, setCargandoLista] = useState(true);

  // Cargar lista al iniciar
  useEffect(() => {
    fetchInspectores();
  }, []);

  const fetchInspectores = async () => {
    setCargandoLista(true);
    // Buscamos solo a los que tienen rol de inspector
    const { data, error } = await supabase
      .from('perfiles')
      .select('*')
      .eq('rol', 'inspector')
      .order('nombre_completo', { ascending: true });

    if (!error && data) {
      setInspectores(data);
    }
    setCargandoLista(false);
  };

  // --- FUNCIONES CRUD ---

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // 1. Crear el usuario en Auth (Contraseña por defecto)
    const { error } = await supabase.auth.signUp({
      email,
      password: '123456', 
      options: {
        emailRedirectTo: window.location.origin + '/confirmacion',
        data: { full_name: nombre }
      }
    });

    if (error) {
      setMensaje({ tipo: 'error', texto: error.message });
    } else {
      setMensaje({ tipo: 'exito', texto: 'CREDENCIALES GENERADAS Y ENVIADAS AL CORREO.' });
      setEmail(''); 
      setNombre('');
      // Refrescamos la lista para que aparezca el nuevo
      setTimeout(fetchInspectores, 1000); 
    }
    setLoading(false);
    setTimeout(() => setMensaje({ tipo: '', texto: '' }), 5000);
  };

  const handleRestablecerClave = async (correo: string) => {
    if (!window.confirm(`¿Enviar enlace de recuperación de contraseña a ${correo}?`)) return;
    
    const { error } = await supabase.auth.resetPasswordForEmail(correo, {
      redirectTo: window.location.origin + '/reset-password',
    });

    if (error) alert("Error al enviar el correo: " + error.message);
    else alert("Correo de recuperación enviado con éxito.");
  };

  const handleDarDeBaja = async (id: string, nombreInspector: string) => {
    if (!window.confirm(`⚠️ ADVERTENCIA: ¿Está seguro que desea dar de baja al inspector ${nombreInspector}? Perderá el acceso al sistema inmediatamente.`)) return;

    // Al eliminar su perfil, las políticas de seguridad (RLS) le bloquean el acceso a las inspecciones
    const { error } = await supabase.from('perfiles').delete().eq('id', id);
    
    if (error) {
      alert("Error al dar de baja. Verifique que no tenga inspecciones activas asignadas.");
    } else {
      alert("Personal dado de baja exitosamente.");
      fetchInspectores();
    }
  };

  // Filtrado rápido de la lista
  const inspectoresFiltrados = inspectores.filter(i => 
    i.nombre_completo?.toLowerCase().includes(busqueda.toLowerCase()) || 
    i.email?.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="max-w-[1400px] mx-auto animate-in fade-in duration-700 space-y-8">
      
      <header className="mb-8">
        <h1 className="text-4xl font-black text-[#121212] tracking-tighter uppercase">Gestión de <span className="text-red-600">Personal</span></h1>
        <p className="text-slate-500 font-bold text-[10px] tracking-[3px] uppercase">Control y Administración de Inspectores</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* COLUMNA 1: FORMULARIO DE ALTA (1/3 del espacio) */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-[2rem] shadow-xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="bg-gradient-to-br from-[#121212] to-slate-900 p-8 text-white text-center relative overflow-hidden">
              <div className="absolute right-[-10%] top-[-10%] opacity-10">
                <UserPlus size={120} />
              </div>
              <div className="w-16 h-16 bg-red-600 rounded-2xl flex items-center justify-center shadow-lg shadow-red-900/40 mb-4 mx-auto relative z-10">
                <UserPlus size={32} />
              </div>
              <h2 className="text-xl font-black uppercase tracking-tight relative z-10">Nuevo Ingreso</h2>
              <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest mt-1 relative z-10">Asignación de credenciales</p>
            </div>

            <form onSubmit={handleRegister} className="p-8 space-y-5 bg-white">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-[2px] ml-1">Nombre Completo</label>
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-red-600 transition-colors" size={18} />
                    <input 
                      type="text" required value={nombre} onChange={(e) => setNombre(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 pl-12 pr-4 py-3.5 rounded-xl outline-none focus:border-red-600/50 focus:ring-4 focus:ring-red-600/5 transition-all font-bold text-sm text-[#121212]"
                      placeholder="Ej. Pedro Pérez"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-[2px] ml-1">Correo Institucional</label>
                  <div className="relative group">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-red-600 transition-colors" size={18} />
                    <input 
                      type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 pl-12 pr-4 py-3.5 rounded-xl outline-none focus:border-red-600/50 focus:ring-4 focus:ring-red-600/5 transition-all font-bold text-sm text-[#121212]"
                      placeholder="inspector@institucion.gob.ve"
                    />
                  </div>
                </div>
                
                <div className="bg-blue-50 p-3 rounded-xl flex items-start gap-3 border border-blue-100">
                  <Shield size={16} className="text-blue-600 shrink-0 mt-0.5" />
                  <p className="text-[9px] font-bold text-blue-800 uppercase tracking-wide leading-relaxed">
                    La contraseña inicial por defecto será: <span className="text-black font-black bg-white px-2 py-0.5 rounded shadow-sm">123456</span>
                  </p>
                </div>
              </div>

              <button disabled={loading} className="w-full bg-[#121212] hover:bg-red-600 text-white font-black py-4 rounded-xl shadow-lg transition-all flex items-center justify-center gap-3 group disabled:opacity-50 mt-4 text-[10px] uppercase tracking-widest">
                {loading ? 'PROCESANDO...' : 'GENERAR ACCESO'}
                <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </button>

              {mensaje.texto && (
                <div className={`p-3 rounded-xl text-center text-[9px] font-black uppercase tracking-widest border animate-in slide-in-from-bottom-2 ${mensaje.tipo === 'exito' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                  {mensaje.texto}
                </div>
              )}
            </form>
          </div>
        </div>

        {/* COLUMNA 2: DIRECTORIO ACTIVO (2/3 del espacio) */}
        <div className="lg:col-span-2 bg-white rounded-[2rem] shadow-xl border border-slate-200 p-8 flex flex-col h-[700px]">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
            <div>
              <h3 className="text-xl font-black text-[#121212] tracking-tight flex items-center gap-2">
                <Shield size={20} className="text-red-600" /> Directorio Operativo
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Nómina activa de inspectores</p>
            </div>
            
            <div className="relative w-full md:w-64 group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-red-600 transition-colors" size={16} />
              <input 
                type="text" placeholder="Buscar personal..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 pl-10 pr-4 py-2.5 rounded-xl outline-none focus:border-red-600/50 text-xs font-bold text-[#121212] transition-all"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
            {cargandoLista ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-3">
                <div className="w-8 h-8 border-4 border-slate-200 border-t-red-600 rounded-full animate-spin"></div>
                <span className="text-[10px] font-black uppercase tracking-widest">Sincronizando...</span>
              </div>
            ) : inspectoresFiltrados.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <AlertCircle size={40} className="text-slate-300 mb-3" />
                <p className="text-slate-500 font-bold text-sm">No se encontraron registros</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-1">Verifique la búsqueda o ingrese un nuevo funcionario.</p>
              </div>
            ) : (
              inspectoresFiltrados.map((inspector) => (
                <div key={inspector.id} className="group bg-white border border-slate-100 p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 hover:border-red-200 hover:shadow-md transition-all">
                  
                  {/* Info del Inspector */}
                  <div className="flex items-center gap-4 w-full sm:w-auto">
                    <div className="w-12 h-12 rounded-full bg-[#121212] text-white flex items-center justify-center font-black text-lg shadow-inner shrink-0">
                      {inspector.nombre_completo.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-black text-[#121212] text-sm uppercase tracking-tight">{inspector.nombre_completo}</h4>
                      <p className="text-[10px] font-bold text-slate-500 flex items-center gap-1 mt-0.5">
                        <Mail size={10} /> {inspector.email || 'Sin correo registrado'}
                      </p>
                    </div>
                  </div>

                  {/* Estado y Acciones */}
                  <div className="flex items-center gap-3 w-full sm:w-auto justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                    <span className="px-3 py-1 bg-green-50 text-green-600 border border-green-200 rounded-lg text-[9px] font-black uppercase tracking-widest flex items-center gap-1 mr-2">
                      <CheckCircle size={10} /> Activo
                    </span>
                    
                    <button 
                      onClick={() => handleRestablecerClave(inspector.email)}
                      className="p-2.5 bg-slate-50 text-slate-500 hover:bg-[#121212] hover:text-white rounded-xl transition-colors shadow-sm"
                      title="Enviar correo para cambiar contraseña"
                    >
                      <Key size={16} />
                    </button>
                    <button 
                      onClick={() => handleDarDeBaja(inspector.id, inspector.nombre_completo)}
                      className="p-2.5 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-xl transition-colors shadow-sm"
                      title="Dar de baja (Eliminar del sistema)"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default NuevoInspector;