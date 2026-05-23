import React, { useEffect, useState, useMemo } from 'react';
import { supabase } from '../lib/supbaseClient';
import { 
  Search, Eye, ChevronUp, MapPin, Calendar, 
  CheckCircle, FileDown, AlertCircle, Users, Shield, 
  XCircle, LayoutList, History, UploadCloud, 
  Trash2, X, RefreshCcw, Clock
} from 'lucide-react';

const VistaInspector = () => {
  const [inspecciones, setInspecciones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandirFila, setExpandirFila] = useState<string | null>(null);
  
  // PESTAÑAS Y FILTROS
  const [pestañaActiva, setPestañaActiva] = useState<'activas' | 'realizadas'>('activas');
  const [busqueda, setBusqueda] = useState('');
  const [busquedaDebounce, setBusquedaDebounce] = useState('');
  const [filtroFecha, setFiltroFecha] = useState('');

  // ESTADOS DE CARGA DE MÚLTIPLES ARCHIVOS
  const [subiendoId, setSubiendoId] = useState<string | null>(null);
  const [archivosStaged, setArchivosStaged] = useState<Record<string, File[]>>({});

  useEffect(() => {
    const manejadorTimer = setTimeout(() => { setBusquedaDebounce(busqueda); }, 300);
    return () => clearTimeout(manejadorTimer);
  }, [busqueda]);

  useEffect(() => {
    fetchMisInspecciones();
  }, []);

  const fetchMisInspecciones = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session) {
      const { data, error } = await supabase
        .from('inspeccion_inspectores')
        .select(`
          inspecciones (
            id, titulo, descripcion, ubicacion, fecha_programada, prioridad, estado, comentario_jefe, evidencias,
            inspeccion_inspectores (perfiles (nombre_completo))
          )
        `)
        .eq('inspector_id', session.user.id);

      if (!error && data) {
        const inspeccionesFormateadas = data
          .map((item: any) => item.inspecciones)
          .filter((ins: any) => ins !== null)
          .sort((a: any, b: any) => new Date(b.fecha_programada).getTime() - new Date(a.fecha_programada).getTime());
        setInspecciones(inspeccionesFormateadas);
      }
    }
    setLoading(false);
  };

  // --- LÓGICA DE ARCHIVOS STAGED Y CARGA MULTIPLE ---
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

  const eliminarArchivoSubido = async (inspeccionId: string, indexArchivo: number) => {
    if (!window.confirm("¿Seguro que desea eliminar este archivo? Deberá subir uno nuevo si la inspección lo requiere.")) return;

    const ins = inspecciones.find(i => i.id === inspeccionId);
    let nuevasEvidencias = [];
    
    try {
      if (typeof ins.evidencias === 'string') nuevasEvidencias = JSON.parse(ins.evidencias);
      else if (Array.isArray(ins.evidencias)) nuevasEvidencias = [...ins.evidencias];
    } catch (e) {}

    const archivoAEliminar = nuevasEvidencias[indexArchivo];
    
    try {
      // Intenta borrar del storage (asumiendo bucket 'archivos' o 'inspecciones')
      const rutaRelativa = archivoAEliminar.url.split('/storage/v1/object/public/')[1];
      if (rutaRelativa) {
        const bucket = rutaRelativa.split('/')[0];
        const path = rutaRelativa.substring(bucket.length + 1);
        await supabase.storage.from(bucket).remove([path]);
      }
    } catch (error) {
      console.log("No se pudo borrar del storage, pero se removerá de la base de datos.");
    }

    nuevasEvidencias.splice(indexArchivo, 1);
    await supabase.from('inspecciones').update({ evidencias: JSON.stringify(nuevasEvidencias) }).eq('id', inspeccionId);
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
        
        // Asegúrate de que el bucket se llame 'archivos' o cambia el nombre aquí
        const { error: uploadError } = await supabase.storage.from('inspecciones').upload(fileName, file);
        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage.from('inspecciones').getPublicUrl(fileName);
        nuevasEvidencias.push({ nombre: file.name, url: publicUrl });
      }

      const inspeccionActual = inspecciones.find(i => i.id === inspeccionId);
      
      let evidenciasPrevias = [];
      try {
        if (typeof inspeccionActual.evidencias === 'string') evidenciasPrevias = JSON.parse(inspeccionActual.evidencias);
        else if (Array.isArray(inspeccionActual.evidencias)) evidenciasPrevias = [...inspeccionActual.evidencias];
      } catch (e) {}

      const evidenciasFinales = [...evidenciasPrevias, ...nuevasEvidencias];

      const { error: updateError } = await supabase
        .from('inspecciones')
        .update({
          evidencias: JSON.stringify(evidenciasFinales),
          estado: 'revision' 
        })
        .eq('id', inspeccionId);

      if (updateError) throw updateError;

      // ENVIAR NOTIFICACIÓN AL JEFE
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
      alert(esCorreccion ? "Corrección enviada al Jefe." : "Evidencias cargadas exitosamente.");
      fetchMisInspecciones();
    } catch (error: any) {
      alert("Error al cargar: " + error.message);
    } finally {
      setSubiendoId(null);
    }
  };

  const inspeccionesMostradas = useMemo(() => {
    return inspecciones.filter(ins => {
      const cumplePestaña = pestañaActiva === 'activas' ? ins.estado !== 'completada' : ins.estado === 'completada';
      const textoBusqueda = busquedaDebounce.toLowerCase();
      const coincideBusqueda = (ins.titulo && ins.titulo.toLowerCase().includes(textoBusqueda)) || (ins.ubicacion && ins.ubicacion.toLowerCase().includes(textoBusqueda));
      const coincideFecha = !filtroFecha || ins.fecha_programada === filtroFecha;
      return cumplePestaña && coincideBusqueda && coincideFecha;
    });
  }, [inspecciones, busquedaDebounce, filtroFecha, pestañaActiva]);

  if (loading) return (
    <div className="flex justify-center items-center h-64 text-slate-400">
      <div className="w-8 h-8 border-4 border-slate-200 border-t-red-600 rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-[1400px] mx-auto">
      
      {/* HEADER Y TABS */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-4xl font-black text-[#121212] tracking-tighter uppercase">Panel <span className="text-red-600">Operativo</span></h1>
          <p className="text-slate-500 font-bold text-[10px] tracking-[3px] uppercase">Control de Asignaciones</p>
        </div>

        <div className="flex bg-white border border-slate-200 p-1.5 rounded-2xl shadow-sm w-full xl:w-auto">
          <button onClick={() => { setPestañaActiva('activas'); setExpandirFila(null); }} className={`flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${pestañaActiva === 'activas' ? 'bg-[#121212] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}>
            <LayoutList size={16} className={pestañaActiva === 'activas' ? 'text-red-500' : ''} /> Misiones Activas
          </button>
          <button onClick={() => { setPestañaActiva('realizadas'); setExpandirFila(null); }} className={`flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${pestañaActiva === 'realizadas' ? 'bg-green-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}>
            <History size={16} /> Historial Realizado
          </button>
        </div>
      </div>

      {/* FILTROS */}
      <div className="bg-[#1a1a1a] p-4 rounded-2xl flex flex-col md:flex-row gap-4 shadow-xl transition-all focus-within:shadow-red-600/10">
        <div className="flex-1 relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-red-500 transition-colors" size={18} />
          <input type="text" placeholder="Buscar por título o ubicación..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="w-full pl-12 pr-4 py-3 bg-[#121212] border border-white/5 rounded-xl text-white outline-none focus:border-red-600/50 font-bold text-sm transition-all" />
        </div>
        <input type="date" value={filtroFecha} onChange={(e) => setFiltroFecha(e.target.value)} className="bg-[#121212] text-slate-400 border border-white/10 px-4 py-3 rounded-xl outline-none font-bold text-xs uppercase cursor-pointer hover:border-white/20 transition-colors w-full md:w-auto" />
        {(busqueda || filtroFecha) && (
          <button onClick={() => { setBusqueda(''); setFiltroFecha(''); }} className="bg-white/5 text-slate-300 hover:text-white hover:bg-red-600 px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-colors flex items-center justify-center gap-2">
            <XCircle size={14} /> Limpiar
          </button>
        )}
      </div>

      {/* TABLA DE INSPECCIONES */}
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-[#121212] text-white text-[10px] uppercase tracking-widest font-black">
            <tr>
              <th className="px-6 py-5">Información / Estado</th>
              <th className="px-6 py-5 text-center hidden md:table-cell">Programación</th>
              <th className="px-6 py-5 text-center">Prioridad</th>
              <th className="px-6 py-5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {inspeccionesMostradas.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-16 text-center">
                  {pestañaActiva === 'activas' ? (
                    <><CheckCircle size={40} className="mx-auto text-green-500 mb-4" /><p className="text-slate-800 font-black uppercase tracking-tight text-lg mb-1">Todo al día</p><p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">No tienes inspecciones pendientes.</p></>
                  ) : (
                    <><History size={40} className="mx-auto text-slate-300 mb-4" /><p className="text-slate-800 font-black uppercase tracking-tight text-lg mb-1">Sin Registros</p><p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Aún no tienes inspecciones aprobadas.</p></>
                  )}
                </td>
              </tr>
            ) : (
              inspeccionesMostradas.map((ins) => {
                const esRechazada = ins.estado === 'rechazada';
                const stagedFiles = archivosStaged[ins.id] || [];

                return (
                  <React.Fragment key={ins.id}>
                    <tr className={`group transition-colors ${expandirFila === ins.id ? 'bg-slate-50' : 'hover:bg-slate-50/80'} ${esRechazada && expandirFila !== ins.id ? 'bg-red-50/50' : ''}`}>
                      <td className="px-6 py-6">
                        <div className="flex items-center gap-3">
                          <div>
                            <p className="font-black text-[#121212] text-sm md:text-lg uppercase tracking-tight leading-none mb-1.5">{ins.titulo}</p>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-slate-400 text-[10px] md:text-[11px] font-bold uppercase flex items-center gap-1"><MapPin size={12} className="text-red-600" /> {ins.ubicacion}</p>
                              <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase border ${ins.estado === 'revision' ? 'bg-blue-100 text-blue-700 border-blue-200' : ins.estado === 'completada' ? 'bg-green-100 text-green-700 border-green-200' : ins.estado === 'rechazada' ? 'bg-red-100 text-red-700 border-red-200 animate-pulse' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>{ins.estado.replace('_', ' ')}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-6 text-center hidden md:table-cell">
                        <div className="inline-flex flex-col items-center bg-white px-3 py-1 rounded-xl border border-slate-200 shadow-sm"><Calendar size={12} className="text-red-600 mb-1" /><span className="text-[10px] font-black">{ins.fecha_programada}</span></div>
                      </td>
                      <td className="px-6 py-6 text-center"><span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase border ${ins.prioridad === 'alta' ? 'bg-red-100 text-red-700 border-red-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>{ins.prioridad}</span></td>
                      <td className="px-6 py-6 text-right">
                        <button onClick={() => { setExpandirFila(expandirFila === ins.id ? null : ins.id); }} className={`p-3 text-white rounded-xl transition-all shadow-md group-hover:scale-105 ${esRechazada ? 'bg-red-600 hover:bg-red-700' : 'bg-[#121212] hover:bg-red-600'}`}>
                          {expandirFila === ins.id ? <ChevronUp size={16} /> : <Eye size={16} />}
                        </button>
                      </td>
                    </tr>

                    {/* FILA EXPANDIDA */}
                    {expandirFila === ins.id && (
                      <tr className="bg-slate-50 animate-in slide-in-from-top-2 duration-300">
                        <td colSpan={4} className={`px-6 md:px-12 py-10 border-l-8 ${pestañaActiva === 'realizadas' ? 'border-green-500' : (esRechazada ? 'border-red-600' : 'border-[#121212]')}`}>
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                            
                            {/* COLUMNA IZQUIERDA: Info de la Misión */}
                            <div className="space-y-8">
                              <div><h4 className="text-[10px] font-black text-[#121212] uppercase tracking-widest mb-2">Objetivos de la Misión</h4><p className="text-slate-700 leading-relaxed font-medium text-sm bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">{ins.descripcion}</p></div>
                              <div>
                                <h4 className="text-[10px] font-black text-[#121212] uppercase tracking-widest mb-2">Equipo Asignado</h4>
                                <div className="flex flex-wrap gap-2">
                                  {ins.inspeccion_inspectores?.map((rel: any, i: number) => (
                                    <span key={i} className="bg-white border border-slate-200 px-3 py-2 rounded-xl font-bold text-[#121212] flex items-center gap-2 shadow-sm text-[10px] uppercase"><Users size={14} className="text-slate-400" /> {rel.perfiles?.nombre_completo}</span>
                                  ))}
                                </div>
                              </div>
                              
                              {/* ALERTA DE RECHAZO */}
                              {esRechazada && (
                                <div className="p-5 rounded-2xl bg-red-50 border border-red-200 shadow-inner">
                                  <h4 className="text-[10px] font-black uppercase tracking-widest mb-2 flex items-center gap-2 text-red-700">
                                    <AlertCircle size={16} /> CORRECCIÓN REQUERIDA POR JEFATURA
                                  </h4>
                                  <p className="text-sm font-bold text-slate-800 italic bg-white p-3 rounded-xl border border-red-100">"{ins.comentario_jefe}"</p>
                                  <p className="text-[9px] text-red-500 font-bold uppercase mt-3 tracking-wide">Revise los documentos adjuntos, elimine los erróneos y cargue la corrección.</p>
                                </div>
                              )}
                              
                              {/* OBSERVACIÓN (Sin rechazo) */}
                              {ins.comentario_jefe && !esRechazada && (
                                <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200">
                                  <h4 className="text-[10px] font-black uppercase tracking-widest mb-1 flex items-center gap-2 text-blue-700"><Shield size={14} /> Observación de Jefatura</h4>
                                  <p className="text-xs font-bold text-slate-700 italic">"{ins.comentario_jefe}"</p>
                                </div>
                              )}
                            </div>

                            {/* COLUMNA DERECHA: Gestión de Archivos */}
                            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col">
                              
                              {/* LISTA DE ARCHIVOS YA SUBIDOS EN LA NUBE */}
                              <div className="mb-6">
                                <h4 className="text-[10px] font-black text-[#121212] uppercase tracking-widest border-b border-slate-100 pb-3 flex items-center gap-2 mb-4">
                                  <FileDown size={16} className={pestañaActiva === 'realizadas' ? "text-green-600" : "text-blue-600"} /> 
                                  Documentos en la Nube
                                </h4>
                                
                                {(() => {
                                  let listaEvidencias = [];
                                  try {
                                    if (typeof ins.evidencias === 'string') listaEvidencias = JSON.parse(ins.evidencias);
                                    else if (Array.isArray(ins.evidencias)) listaEvidencias = [...ins.evidencias];
                                  } catch (e) {}

                                  if (listaEvidencias && listaEvidencias.length > 0) {
                                    return (
                                      <div className="space-y-2">
                                        {listaEvidencias.map((archivo: any, i: number) => (
                                          <div key={i} className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 transition-colors group/file">
                                            <div className="flex items-center gap-3 overflow-hidden">
                                              <CheckCircle size={14} className={pestañaActiva === 'realizadas' ? 'text-green-500' : 'text-blue-500'} />
                                              <span className="text-[11px] font-black text-[#121212] truncate max-w-[200px]" title={archivo.nombre}>{archivo.nombre}</span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                              <a href={archivo.url} target="_blank" rel="noreferrer" className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-[9px] font-black text-slate-500 hover:text-[#121212] transition-colors shadow-sm">VER</a>
                                              {pestañaActiva === 'activas' && (
                                                <button onClick={() => eliminarArchivoSubido(ins.id, i)} className="p-1.5 bg-red-50 text-red-500 rounded-lg hover:bg-red-600 hover:text-white transition-colors border border-red-100" title="Eliminar archivo">
                                                  <Trash2 size={12} />
                                                </button>
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    );
                                  } else {
                                    return (
                                      <div className="text-center py-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                                        <p className="text-[9px] font-bold text-slate-400 uppercase">Sin evidencias cargadas.</p>
                                      </div>
                                    );
                                  }
                                })()}
                              </div>

                              {/* ZONA DE STAGING Y SUBIDA (Solo en Misiones Activas) */}
                              {pestañaActiva === 'activas' && (
                                <div className="mt-auto pt-6 border-t border-slate-100 space-y-4">
                                  
                                  {/* Archivos Staged listos para subir */}
                                  {stagedFiles.length > 0 && (
                                    <div className="bg-[#1a1a1a] rounded-2xl p-4 shadow-inner space-y-2">
                                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Listos para Enviar:</p>
                                      {stagedFiles.map((file, i) => (
                                        <div key={i} className="flex items-center justify-between bg-[#121212] p-2.5 rounded-xl border border-white/5">
                                          <span className="text-[10px] font-bold text-white truncate max-w-[200px]">{file.name}</span>
                                          <button onClick={() => removerArchivoStaged(ins.id, i)} className="text-slate-500 hover:text-red-500 p-1"><X size={14} /></button>
                                        </div>
                                      ))}
                                      
                                      <button 
                                        onClick={() => handleCargarTodo(ins.id, esRechazada)}
                                        disabled={subiendoId === ins.id}
                                        className={`w-full py-3 mt-3 text-white rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-lg disabled:opacity-50 ${esRechazada ? 'bg-blue-600 hover:bg-blue-500' : 'bg-green-600 hover:bg-green-500'}`}
                                      >
                                        {subiendoId === ins.id ? <Clock className="animate-spin" size={14}/> : (esRechazada ? <RefreshCcw size={14}/> : <UploadCloud size={14}/>)}
                                        {subiendoId === ins.id ? 'Sincronizando...' : (esRechazada ? 'Enviar Correcciones' : 'Confirmar y Subir Archivos')}
                                      </button>
                                    </div>
                                  )}

                                  {/* Botón selector múltiple */}
                                  <label className="w-full py-4 bg-slate-50 hover:bg-slate-100 text-[#121212] rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer border-2 border-dashed border-slate-300 hover:border-slate-400">
                                    <UploadCloud size={16} className="text-red-600" />
                                    Seleccionar Archivos (PDF, DOCX, IMG)
                                    <input type="file" multiple className="hidden" accept=".pdf,.docx,.pptx,.ppt,.doc,.png,.jpg,.jpeg" onChange={(e) => handleSeleccionarArchivos(e, ins.id)} />
                                  </label>
                                </div>
                              )}

                              {/* Footer Historial */}
                              {pestañaActiva === 'realizadas' && (
                                <div className="mt-auto p-4 bg-green-50 border border-green-200 rounded-2xl flex items-start gap-3">
                                  <CheckCircle size={20} className="text-green-600 shrink-0 mt-0.5" />
                                  <div>
                                    <h5 className="text-[10px] font-black text-green-800 uppercase tracking-widest">Inspección Cerrada</h5>
                                    <p className="text-xs text-green-700 font-medium mt-1">Esta misión ha sido validada y aprobada oficialmente por la Jefatura.</p>
                                  </div>
                                </div>
                              )}

                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default VistaInspector;