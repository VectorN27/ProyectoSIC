import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supbaseClient';
import { 
  FileText, UploadCloud, MapPin, Calendar, 
  AlertCircle, Clock, Eye, X, CheckCircle
} from 'lucide-react';

const VistaInspector = () => {
  const [inspecciones, setInspecciones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [subiendoId, setSubiendoId] = useState<string | null>(null);
  
  // Estado para guardar los archivos seleccionados temporalmente antes de subir
  const [archivosStaged, setArchivosStaged] = useState<Record<string, File[]>>({});

  useEffect(() => {
    fetchMisInspecciones();
  }, []);

  const fetchMisInspecciones = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const { data, error } = await supabase
      .from('inspeccion_inspectores')
      .select(`
        inspecciones (
          id, titulo, descripcion, ubicacion, 
          fecha_programada, prioridad, estado, 
          evidencias, comentario_jefe
        )
      `)
      .eq('inspector_id', session.user.id);

    if (!error && data) {
      setInspecciones(data.map(item => item.inspecciones));
    }
    setLoading(false);
  };

  // Manejar la selección de archivos
  const handleSeleccionarArchivos = (e: React.ChangeEvent<HTMLInputElement>, inspeccionId: string) => {
    if (e.target.files) {
      const nuevosArchivos = Array.from(e.target.files);
      setArchivosStaged(prev => ({
        ...prev,
        [inspeccionId]: [...(prev[inspeccionId] || []), ...nuevosArchivos]
      }));
    }
  };

  // Quitar un archivo de la pre-carga
  const removerArchivoStaged = (inspeccionId: string, index: number) => {
    setArchivosStaged(prev => {
      const listaActualizada = [...prev[inspeccionId]];
      listaActualizada.splice(index, 1);
      return { ...prev, [inspeccionId]: listaActualizada };
    });
  };

  // Botón Final: Subir todo a la nube
  const handleCargarTodo = async (inspeccionId: string) => {
    const files = archivosStaged[inspeccionId];
    if (!files || files.length === 0) return;

    setSubiendoId(inspeccionId);
    try {
      const nuevasEvidencias = [];

      for (const file of files) {
        // Limpiamos el nombre para que no tenga caracteres raros
        const cleanName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
        const fileName = `${inspeccionId}/${Date.now()}_${cleanName}`;
        
        const { error: uploadError } = await supabase.storage
          .from('inspecciones')
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('inspecciones')
          .getPublicUrl(fileName);

        // Agregamos al array de evidencias el nombre y su enlace
        nuevasEvidencias.push({ nombre: file.name, url: publicUrl });
      }

      // Obtener las evidencias que ya estaban en la BD para no borrarlas
      const inspeccionActual = inspecciones.find(i => i.id === inspeccionId);
      const evidenciasPrevias = inspeccionActual?.evidencias || [];
      const evidenciasFinales = [...evidenciasPrevias, ...nuevasEvidencias];

      // Actualizar la base de datos
      const { error: updateError } = await supabase
        .from('inspecciones')
        .update({
          evidencias: evidenciasFinales,
          estado: 'revision'
        })
        .eq('id', inspeccionId);

      if (updateError) throw updateError;

      // --- INICIO CÓDIGO DE NOTIFICACIÓN (Agregar en handleCargarTodo) ---
// 1. Buscamos a los Jefes
const { data: jefes } = await supabase.from('perfiles').select('id').eq('rol', 'inspector_jefe');

if (jefes && jefes.length > 0) {
  const inspeccionActual = inspecciones.find(i => i.id === inspeccionId);
  const notificaciones = jefes.map(jefe => ({
    usuario_id: jefe.id,
    titulo: 'Evidencia Recibida',
    mensaje: `Se han cargado nuevos documentos para la inspección: "${inspeccionActual?.titulo}". Requiere su revisión.`,
    tipo: 'revision'
  }));
  
  await supabase.from('notificaciones').insert(notificaciones);
}
// --- FIN CÓDIGO DE NOTIFICACIÓN ---

      // Limpiar pre-carga y refrescar
      setArchivosStaged(prev => {
        const newState = { ...prev };
        delete newState[inspeccionId];
        return newState;
      });
      
      alert("Evidencias cargadas y enviadas al Jefe.");
      fetchMisInspecciones();
    } catch (error: any) {
      alert("Error al cargar: " + error.message);
    } finally {
      setSubiendoId(null);
    }
  };

  if (loading) return <div className="text-center py-20 font-black animate-pulse text-slate-400">CARGANDO ASIGNACIONES...</div>;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header>
        <h2 className="text-3xl font-black text-[#121212] tracking-tighter uppercase">Mis <span className="text-red-600">Comisiones</span></h2>
        <p className="text-slate-500 font-bold text-[10px] tracking-[2px] uppercase">Panel Operativo de Inspección</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {inspecciones.map((ins) => {
          const stagedFiles = archivosStaged[ins.id] || [];
          
          return (
            <div key={ins.id} className="bg-[#121212] rounded-[2.5rem] p-8 shadow-2xl border border-white/5 flex flex-col relative overflow-hidden group">
              
              <div className="flex justify-between items-start mb-6">
                <div className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                  ins.estado === 'revision' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' :
                  ins.estado === 'completada' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                  ins.estado === 'rechazada' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                  'bg-slate-500/10 text-slate-400 border-slate-500/20'
                }`}>
                  {ins.estado.replace('_', ' ')}
                </div>
              </div>

              <h3 className="text-white text-xl font-black uppercase mb-4 leading-tight group-hover:text-red-500 transition-colors">
                {ins.titulo}
              </h3>

              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-3 text-slate-400 text-xs font-bold">
                  <MapPin size={14} className="text-red-600" /> {ins.ubicacion}
                </div>
              </div>

              {ins.comentario_jefe && ins.estado === 'rechazada' && (
                <div className="mb-6 p-4 bg-red-600/10 border border-red-600/20 rounded-2xl">
                  <p className="text-[10px] text-red-500 font-black uppercase mb-1 flex items-center gap-1">
                    <AlertCircle size={12} /> Observación del Jefe:
                  </p>
                  <p className="text-xs text-slate-300 italic">"{ins.comentario_jefe}"</p>
                </div>
              )}

              {/* LISTA DE ARCHIVOS YA SUBIDOS */}
              {ins.evidencias && ins.evidencias.length > 0 && (
                <div className="mb-6">
                  <p className="text-[10px] text-slate-500 font-black uppercase mb-2">Archivos ya cargados:</p>
                  <div className="space-y-2">
                    {ins.evidencias.map((ev: any, i: number) => (
                      <div key={i} className="flex items-center gap-2 text-[10px] text-slate-300 bg-white/5 p-2 rounded-lg border border-white/5">
                        <CheckCircle size={12} className="text-green-500" />
                        <span className="truncate">{ev.nombre}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-auto space-y-3">
                {/* ARCHIVOS PRE-CARGADOS (Miniaturas) */}
                {stagedFiles.length > 0 && (
                  <div className="bg-slate-900 rounded-2xl p-4 border border-slate-700 space-y-3">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Documentos a subir ({stagedFiles.length}):</p>
                    {stagedFiles.map((file, i) => (
                      <div key={i} className="flex items-center justify-between bg-[#121212] p-2 rounded-xl">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <FileText size={14} className="text-red-600 shrink-0" />
                          <span className="text-[10px] text-white truncate max-w-[150px]">{file.name}</span>
                        </div>
                        <button onClick={() => removerArchivoStaged(ins.id, i)} className="text-slate-500 hover:text-red-500 transition-colors">
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                    
                    {/* BOTÓN DEFINITIVO PARA SUBIR */}
                    <button 
                      onClick={() => handleCargarTodo(ins.id)}
                      disabled={subiendoId === ins.id}
                      className="w-full py-3 mt-2 bg-green-600 hover:bg-green-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 transition-colors"
                    >
                      {subiendoId === ins.id ? <Clock className="animate-spin" size={14}/> : <UploadCloud size={14}/>}
                      {subiendoId === ins.id ? 'Subiendo...' : 'Cargar Archivos al Sistema'}
                    </button>
                  </div>
                )}

                {/* BOTÓN PARA SELECCIONAR ARCHIVOS */}
                <div className="flex gap-2">
                  <button onClick={() => alert(ins.descripcion)} className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest border border-white/10 transition-all flex items-center justify-center gap-2">
                    <Eye size={14} /> Detalles
                  </button>
                  
                  <label className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer border border-slate-700">
                    <UploadCloud size={14} /> Seleccionar
                    <input 
                      type="file" multiple className="hidden" 
                      accept=".pdf,.docx,.pptx,.ppt,.doc,.png,.jpg,.jpeg"
                      onChange={(e) => handleSeleccionarArchivos(e, ins.id)}
                    />
                  </label>
                </div>
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
};

export default VistaInspector;