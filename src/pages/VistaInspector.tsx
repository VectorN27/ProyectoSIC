import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supbaseClient';
import { 
  FileText, UploadCloud, MapPin, Calendar, 
  AlertCircle, Clock, Eye, X, CheckCircle, Trash2, RefreshCcw
} from 'lucide-react';

const VistaInspector = () => {
  const [inspecciones, setInspecciones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [subiendoId, setSubiendoId] = useState<string | null>(null);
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

  const handleSeleccionarArchivos = (e: React.ChangeEvent<HTMLInputElement>, inspeccionId: string) => {
    if (e.target.files) {
      const nuevosArchivos = Array.from(e.target.files);
      setArchivosStaged(prev => ({ ...prev, [inspeccionId]: [...(prev[inspeccionId] || []), ...nuevosArchivos] }));
    }
  };

  const removerArchivoStaged = (inspeccionId: string, index: number) => {
    setArchivosStaged(prev => {
      const listaActualizada = [...prev[inspeccionId]];
      listaActualizada.splice(index, 1);
      return { ...prev, [inspeccionId]: listaActualizada };
    });
  };

  // NUEVA FUNCIÓN: Eliminar un archivo que ya estaba en la nube
  const eliminarArchivoSubido = async (inspeccionId: string, indexArchivo: number) => {
    if (!window.confirm("¿Seguro que desea eliminar este archivo? Deberá subir uno nuevo si la inspección lo requiere.")) return;

    const ins = inspecciones.find(i => i.id === inspeccionId);
    const nuevasEvidencias = [...(ins.evidencias || [])];
    
    // Obtenemos el archivo a eliminar para borrarlo del Storage (opcional pero recomendado para ahorrar espacio)
    const archivoAEliminar = nuevasEvidencias[indexArchivo];
    // Extraemos la ruta del archivo desde la URL para borrarlo del bucket
    const rutaRelativa = archivoAEliminar.url.split('/inspecciones/')[1];
    if (rutaRelativa) {
      await supabase.storage.from('inspecciones').remove([rutaRelativa]);
    }

    // Lo quitamos de la lista
    nuevasEvidencias.splice(indexArchivo, 1);

    // Actualizamos la base de datos
    await supabase.from('inspecciones').update({ evidencias: nuevasEvidencias }).eq('id', inspeccionId);
    fetchMisInspecciones();
  };

  const handleCargarTodo = async (inspeccionId: string, esCorreccion: boolean) => {
    const files = archivosStaged[inspeccionId];
    if (!files || files.length === 0) return;

    setSubiendoId(inspeccionId);
    try {
      const nuevasEvidencias = [];

      for (const file of files) {
        const cleanName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
        const fileName = `${inspeccionId}/${Date.now()}_${cleanName}`;
        
        const { error: uploadError } = await supabase.storage.from('inspecciones').upload(fileName, file);
        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage.from('inspecciones').getPublicUrl(fileName);
        nuevasEvidencias.push({ nombre: file.name, url: publicUrl });
      }

      const inspeccionActual = inspecciones.find(i => i.id === inspeccionId);
      const evidenciasPrevias = inspeccionActual?.evidencias || [];
      const evidenciasFinales = [...evidenciasPrevias, ...nuevasEvidencias];

      // Al subir, automáticamente pasa a 'revision'
      const { error: updateError } = await supabase
        .from('inspecciones')
        .update({
          evidencias: evidenciasFinales,
          estado: 'revision' 
        })
        .eq('id', inspeccionId);

      if (updateError) throw updateError;

      // ENVIAR NOTIFICACIÓN AL JEFE (Sabiendo si es nueva o corrección)
      const { data: jefes } = await supabase.from('perfiles').select('id').eq('rol', 'inspector_jefe');
      if (jefes && jefes.length > 0) {
        const notificaciones = jefes.map(jefe => ({
          usuario_id: jefe.id,
          titulo: esCorreccion ? 'Corrección Recibida' : 'Evidencia Recibida',
          mensaje: esCorreccion 
            ? `El inspector ha subido las correcciones para: "${inspeccionActual?.titulo}".`
            : `Se han cargado nuevos documentos para: "${inspeccionActual?.titulo}".`,
          tipo: 'revision'
        }));
        await supabase.from('notificaciones').insert(notificaciones);
      }

      setArchivosStaged(prev => { const newState = { ...prev }; delete newState[inspeccionId]; return newState; });
      alert(esCorreccion ? "Corrección enviada al Jefe." : "Evidencias cargadas.");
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
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {inspecciones.map((ins) => {
          const stagedFiles = archivosStaged[ins.id] || [];
          const esRechazada = ins.estado === 'rechazada';
          
          return (
            <div key={ins.id} className={`bg-[#121212] rounded-[2.5rem] p-8 shadow-2xl border flex flex-col relative overflow-hidden group ${esRechazada ? 'border-red-600/50' : 'border-white/5'}`}>
              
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

              <h3 className="text-white text-xl font-black uppercase mb-4 leading-tight">{ins.titulo}</h3>

              {/* SI ESTÁ RECHAZADA, MOSTRAMOS LA ALERTA */}
              {esRechazada && (
                <div className="mb-6 p-4 bg-red-600/10 border border-red-600/30 rounded-2xl animate-pulse">
                  <p className="text-[10px] text-red-500 font-black uppercase mb-1 flex items-center gap-1">
                    <AlertCircle size={12} /> CORRECCIÓN REQUERIDA:
                  </p>
                  <p className="text-xs text-slate-300 font-medium">"{ins.comentario_jefe}"</p>
                  <p className="text-[9px] text-red-400 font-bold uppercase mt-3">Elimine los archivos incorrectos y suba los nuevos.</p>
                </div>
              )}

              {/* LISTA DE ARCHIVOS YA SUBIDOS */}
              {ins.evidencias && ins.evidencias.length > 0 && (
                <div className="mb-6">
                  <p className="text-[10px] text-slate-500 font-black uppercase mb-2">Archivos Actuales:</p>
                  <div className="space-y-2">
                    {ins.evidencias.map((ev: any, i: number) => (
                      <div key={i} className="flex items-center justify-between text-[10px] text-slate-300 bg-white/5 p-2 rounded-lg border border-white/5 group/file">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <CheckCircle size={12} className={ins.estado === 'completada' ? 'text-green-500' : 'text-slate-500'} />
                          <span className="truncate max-w-[120px]">{ev.nombre}</span>
                        </div>
                        {/* BOTÓN PARA ELIMINAR ARCHIVO (Solo si no está completada) */}
                        {ins.estado !== 'completada' && (
                          <button onClick={() => eliminarArchivoSubido(ins.id, i)} className="p-1.5 bg-red-600/10 text-red-500 rounded hover:bg-red-600 hover:text-white transition-colors" title="Eliminar este archivo">
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-auto space-y-3">
                {stagedFiles.length > 0 && (
                  <div className="bg-slate-900 rounded-2xl p-4 border border-slate-700 space-y-3">
                    {stagedFiles.map((file, i) => (
                      <div key={i} className="flex items-center justify-between bg-[#121212] p-2 rounded-xl">
                        <span className="text-[10px] text-white truncate max-w-[150px]">{file.name}</span>
                        <button onClick={() => removerArchivoStaged(ins.id, i)} className="text-slate-500 hover:text-red-500"><X size={14} /></button>
                      </div>
                    ))}
                    
                    {/* BOTÓN DEFINITIVO QUE CAMBIA SI ES CORRECCIÓN */}
                    <button 
                      onClick={() => handleCargarTodo(ins.id, esRechazada)}
                      disabled={subiendoId === ins.id}
                      className={`w-full py-3 mt-2 text-white rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 transition-colors ${esRechazada ? 'bg-blue-600 hover:bg-blue-500' : 'bg-green-600 hover:bg-green-500'}`}
                    >
                      {subiendoId === ins.id ? <Clock className="animate-spin" size={14}/> : (esRechazada ? <RefreshCcw size={14}/> : <UploadCloud size={14}/>)}
                      {subiendoId === ins.id ? 'Subiendo...' : (esRechazada ? 'Enviar Corrección' : 'Cargar Archivos')}
                    </button>
                  </div>
                )}

                {ins.estado !== 'completada' && (
                  <div className="flex gap-2">
                    <label className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer border border-slate-700">
                      <UploadCloud size={14} /> Seleccionar Archivos
                      <input type="file" multiple className="hidden" accept=".pdf,.docx,.pptx,.ppt,.doc,.png,.jpg,.jpeg" onChange={(e) => handleSeleccionarArchivos(e, ins.id)} />
                    </label>
                  </div>
                )}
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
};

export default VistaInspector;