import React, { useEffect, useState, useMemo } from 'react';
import { supabase } from '../lib/supbaseClient';
import { 
  Plus, Search, Filter, MoreVertical, Users, 
  MapPin, Trash2, Edit3, Calendar, ChevronDown, ChevronUp, Eye,
  FileDown, CheckCircle, XCircle, AlertCircle, MessageSquare,
  Shield, Clock, RefreshCcw
} from 'lucide-react';
import FormularioInspeccion from '../components/FormularioInspeccion';

const Inspecciones = () => {
  const [inspecciones, setInspecciones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [mostrandoForm, setMostrandoForm] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [expandirFila, setExpandirFila] = useState<string | null>(null);
  
  const [inspeccionSeleccionada, setInspeccionSeleccionada] = useState<any>(null);
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [filtroFecha, setFiltroFecha] = useState('');

  // ESTADOS OPTIMIZADOS PARA BÚSQUEDA
  const [busqueda, setBusqueda] = useState('');
  const [busquedaDebounce, setBusquedaDebounce] = useState('');

  const [comentarioRechazo, setComentarioRechazo] = useState('');
  const [mostrandoInputRechazo, setMostrandoInputRechazo] = useState<string | null>(null);

  useEffect(() => {
    getRoleAndData();
  }, []);

  // EFECTO DEBOUNCE: Espera 300ms después de que el usuario deja de escribir para filtrar
  useEffect(() => {
    const manejadorTimer = setTimeout(() => {
      setBusquedaDebounce(busqueda);
    }, 300);

    return () => clearTimeout(manejadorTimer);
  }, [busqueda]);

  const getRoleAndData = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const { data: perfil } = await supabase.from('perfiles').select('rol').eq('id', session.user.id).single();
      setUserRole(perfil?.rol || null);
    }
    fetchInspecciones();
  };

  const fetchInspecciones = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('inspecciones')
      .select('*, inspeccion_inspectores(perfiles(nombre_completo))')
      .order('fecha_programada', { ascending: true });

    if (!error) setInspecciones(data || []);
    setLoading(false);
  };

  const gestionarVeredicto = async (id: string, nuevoEstado: 'completada' | 'rechazada') => {
    if (nuevoEstado === 'rechazada' && !comentarioRechazo) {
      alert("Por favor, indique el motivo del rechazo.");
      return;
    }

    const { error } = await supabase
      .from('inspecciones')
      .update({ 
        estado: nuevoEstado,
        comentario_jefe: nuevoEstado === 'rechazada' ? comentarioRechazo : null 
      })
      .eq('id', id);

    if (!error) {
      const { data: asignados } = await supabase.from('inspeccion_inspectores').select('inspector_id').eq('inspeccion_id', id);
      const inspeccionActual = inspecciones.find(i => i.id === id);

      if (asignados && asignados.length > 0) {
        const titulo = nuevoEstado === 'completada' ? 'Inspección Aprobada' : 'Inspección Rechazada';
        const mensajeBase = nuevoEstado === 'completada' 
          ? `El jefe ha aprobado la documentación de la inspección: "${inspeccionActual?.titulo}". ¡Buen trabajo!` 
          : `Su documentación para "${inspeccionActual?.titulo}" ha sido rechazada. Motivo: ${comentarioRechazo}`;
        
        const notificaciones = asignados.map(a => ({
          usuario_id: a.inspector_id,
          titulo: titulo,
          mensaje: mensajeBase,
          tipo: nuevoEstado === 'completada' ? 'aprobada' : 'rechazada'
        }));

        await supabase.from('notificaciones').insert(notificaciones);
      }

      setMostrandoInputRechazo(null);
      setComentarioRechazo('');
      fetchInspecciones();
    }
  };

  const eliminarInspeccion = async (id: string) => {
    if (window.confirm("¿ELIMINAR ESTA ORDEN DE INSPECCIÓN?")) {
      await supabase.from('inspecciones').delete().eq('id', id);
      fetchInspecciones();
    }
  };

  // MEMOIZACIÓN DEL FILTRO: Mucho más rápido, solo recalcula cuando es estrictamente necesario
  const inspeccionesFiltradas = useMemo(() => {
    return inspecciones.filter(ins => {
      // Usamos busquedaDebounce en lugar de la búsqueda en tiempo real
      const textoBusqueda = busquedaDebounce.toLowerCase();
      const coincideBusqueda = 
        (ins.titulo && ins.titulo.toLowerCase().includes(textoBusqueda)) || 
        (ins.ubicacion && ins.ubicacion.toLowerCase().includes(textoBusqueda));
      
      const coincideEstado = filtroEstado === 'todos' || ins.estado === filtroEstado;
      const coincideFecha = !filtroFecha || ins.fecha_programada === filtroFecha;
      
      return coincideBusqueda && coincideEstado && coincideFecha;
    });
  }, [inspecciones, busquedaDebounce, filtroEstado, filtroFecha]);

  if (mostrandoForm) {
    return <FormularioInspeccion inspeccionAEditar={inspeccionSeleccionada} alCerrar={() => { setMostrandoForm(false); setInspeccionSeleccionada(null); fetchInspecciones(); }} />;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header Estilizado */}
      <div className="flex flex-col md:flex-row justify-between items-end gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-4xl font-black text-[#121212] tracking-tighter uppercase">Gestión de <span className="text-red-600">Órdenes</span></h1>
          <p className="text-slate-500 font-bold text-[10px] tracking-[3px] uppercase">Secretaría de Inspección</p>
        </div>
        {userRole === 'inspector_jefe' && (
          <button onClick={() => { setInspeccionSeleccionada(null); setMostrandoForm(true); }} className="bg-red-600 text-white px-8 py-3 rounded-xl font-black shadow-lg shadow-red-900/20 flex items-center gap-2">
            <Plus size={18} strokeWidth={3} /> NUEVA ASIGNACIÓN
          </button>
        )}
      </div>

      {/* Barra de Filtros Optimizada */}
      <div className="bg-[#1a1a1a] p-4 rounded-2xl flex flex-col lg:flex-row gap-4 shadow-2xl transition-all focus-within:shadow-red-600/10">
        <div className="flex-1 relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-red-500 transition-colors" size={18} />
          <input 
            type="text" 
            placeholder="Buscar por título o ubicación..." 
            value={busqueda} 
            onChange={(e) => setBusqueda(e.target.value)} 
            className="w-full pl-12 pr-4 py-3 bg-[#121212] border border-white/5 rounded-xl text-white outline-none focus:border-red-600/50 font-bold text-sm transition-all" 
          />
        </div>
        <select 
          value={filtroEstado} 
          onChange={(e) => setFiltroEstado(e.target.value)}
          className="bg-[#121212] text-slate-400 border border-white/10 px-4 py-3 rounded-xl outline-none font-bold text-xs uppercase cursor-pointer hover:border-white/20 transition-colors"
        >
          <option value="todos">Todos los Estados</option>
          <option value="pendiente">Pendientes</option>
          <option value="revision">En Revisión</option>
          <option value="completada">Completadas</option>
          <option value="rechazada">Rechazadas</option>
        </select>
        <input 
          type="date" 
          value={filtroFecha} 
          onChange={(e) => setFiltroFecha(e.target.value)} 
          className="bg-[#121212] text-slate-400 border border-white/10 px-4 py-3 rounded-xl outline-none font-bold text-xs uppercase cursor-pointer hover:border-white/20 transition-colors" 
        />
        
        {/* Botón para limpiar filtros rápido */}
        {(busqueda || filtroEstado !== 'todos' || filtroFecha) && (
          <button 
            onClick={() => { setBusqueda(''); setFiltroEstado('todos'); setFiltroFecha(''); }}
            className="bg-white/5 text-slate-300 hover:text-white hover:bg-red-600 px-4 py-3 rounded-xl font-bold text-[10px] uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
          >
            <XCircle size={14} /> Limpiar
          </button>
        )}
      </div>

      {/* Tabla Dinámica */}
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-[#121212] text-white text-[10px] uppercase tracking-widest font-black">
            <tr>
              <th className="px-6 py-5">Información / Estado</th>
              <th className="px-6 py-5 text-center">Programación</th>
              <th className="px-6 py-5 text-center">Prioridad</th>
              <th className="px-6 py-5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {inspeccionesFiltradas.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center">
                  <Search size={32} className="mx-auto text-slate-300 mb-4" />
                  <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No se encontraron inspecciones con esos filtros.</p>
                </td>
              </tr>
            ) : (
              inspeccionesFiltradas.map((ins) => (
                <React.Fragment key={ins.id}>
                  <tr className={`group transition-colors ${expandirFila === ins.id ? 'bg-slate-50' : 'hover:bg-slate-50/80'}`}>
                    <td className="px-6 py-6">
                      <div className="flex items-center gap-3">
                        <div>
                          <p className="font-black text-[#121212] text-lg uppercase tracking-tight leading-none mb-1">{ins.titulo}</p>
                          <div className="flex items-center gap-3">
                            <p className="text-slate-400 text-[11px] font-bold uppercase flex items-center gap-1"><MapPin size={12} className="text-red-600" /> {ins.ubicacion}</p>
                            <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase border ${
                              ins.estado === 'revision' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                              ins.estado === 'completada' ? 'bg-green-100 text-green-700 border-green-200' :
                              ins.estado === 'rechazada' ? 'bg-red-100 text-red-700 border-red-200' :
                              'bg-slate-100 text-slate-500 border-slate-200'
                            }`}>
                              {ins.estado}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-6 text-center">
                      <div className="inline-flex flex-col items-center bg-white px-3 py-1 rounded-xl border border-slate-200 shadow-sm">
                        <Calendar size={12} className="text-red-600 mb-1" />
                        <span className="text-[10px] font-black">{ins.fecha_programada}</span>
                      </div>
                    </td>
                    <td className="px-6 py-6 text-center">
                      <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase border ${ins.prioridad === 'alta' ? 'bg-red-100 text-red-700 border-red-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                        {ins.prioridad}
                      </span>
                    </td>
                    <td className="px-6 py-6 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setExpandirFila(expandirFila === ins.id ? null : ins.id)} className={`p-2 rounded-lg transition-all shadow-sm ${ins.estado === 'revision' ? 'bg-blue-600 text-white animate-pulse' : 'bg-slate-100 text-slate-600 hover:bg-red-600 hover:text-white'}`}>
                          {expandirFila === ins.id ? <ChevronUp size={16} /> : <Eye size={16} />}
                        </button>
                        {userRole === 'inspector_jefe' && (
                          <>
                            <button onClick={() => { setInspeccionSeleccionada(ins); setMostrandoForm(true); }} className="p-2 bg-slate-100 text-slate-600 hover:bg-[#121212] hover:text-white rounded-lg transition-all shadow-sm">
                              <Edit3 size={16} />
                            </button>
                            <button onClick={() => eliminarInspeccion(ins.id)} className="p-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-lg transition-all shadow-sm">
                              <Trash2 size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>

                  {/* FILA EXPANDIBLE */}
                  {expandirFila === ins.id && (
                    <tr className="bg-slate-50 animate-in slide-in-from-top-2 duration-300">
                      <td colSpan={4} className="px-12 py-10 border-l-8 border-red-600">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                          
                          {/* Columna 1 */}
                          <div className="space-y-6">
                            <div>
                              <h4 className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-2">Objetivos de la Misión</h4>
                              <p className="text-slate-700 leading-relaxed font-medium text-sm">{ins.descripcion || 'Sin descripción.'}</p>
                            </div>
                            <div>
                              <h4 className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-2">Equipo Asignado</h4>
                              <div className="flex flex-wrap gap-2">
                                {ins.inspeccion_inspectores?.map((rel: any, i: number) => (
                                  <span key={i} className="bg-white border border-slate-200 px-3 py-1.5 rounded-xl font-bold text-[#121212] flex items-center gap-2 shadow-sm text-[10px] uppercase">
                                    <Users size={12} className="text-red-600" /> {rel.perfiles.nombre_completo}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Columna 2 */}
                          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                            <h4 className="text-[10px] font-black text-[#121212] uppercase tracking-widest border-b pb-2 flex items-center gap-2">
                              <FileDown size={14} className="text-red-600" /> Evidencia Documental
                            </h4>
                            
                            {(() => {
                              let listaEvidencias = [];
                              try {
                                if (typeof ins.evidencias === 'string') {
                                  listaEvidencias = JSON.parse(ins.evidencias);
                                } else if (Array.isArray(ins.evidencias)) {
                                  listaEvidencias = ins.evidencias;
                                }
                              } catch (e) {
                                console.error("Error al leer evidencias:", e);
                              }

                              if (listaEvidencias && listaEvidencias.length > 0) {
                                return (
                                  <div className="space-y-3">
                                    {listaEvidencias.map((archivo: any, i: number) => (
                                      <div key={i} className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-dashed border-slate-300 hover:border-red-300 transition-colors">
                                        <div className="flex items-center gap-3 overflow-hidden">
                                          <div className="p-2 bg-red-100 rounded-lg text-red-600 shrink-0">
                                            <FileDown size={16} />
                                          </div>
                                          <span className="text-[11px] font-black text-[#121212] truncate" title={archivo.nombre}>
                                            {archivo.nombre}
                                          </span>
                                        </div>
                                        <a 
                                          href={archivo.url} 
                                          target="_blank" 
                                          rel="noreferrer" 
                                          className="text-[9px] font-black text-white bg-[#121212] px-3 py-1.5 rounded-lg hover:bg-red-600 transition-colors shrink-0 ml-2 shadow-md"
                                        >
                                          DESCARGAR
                                        </a>
                                      </div>
                                    ))}
                                  </div>
                                );
                              } else {
                                return (
                                  <div className="text-center py-6">
                                    <AlertCircle size={24} className="mx-auto text-slate-300 mb-2" />
                                    <p className="text-[10px] font-bold text-slate-400 uppercase italic">Sin archivos cargados aún</p>
                                  </div>
                                );
                              }
                            })()}
                          </div>

                          {/* Columna 3 */}
                          <div className="space-y-4">
                            <h4 className="text-[10px] font-black text-[#121212] uppercase tracking-widest flex items-center gap-2">
                              <Shield size={14} className="text-red-600" /> Veredicto de Jefatura
                            </h4>
                            
                            {ins.estado === 'revision' ? (
                              <div className="bg-[#121212] p-6 rounded-3xl shadow-xl space-y-4">
                                {ins.comentario_jefe && (
                                  <div className="bg-blue-500/10 border border-blue-500/20 p-3 rounded-xl mb-4">
                                    <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-1 mb-1">
                                      <RefreshCcw size={10} /> Evaluando Corrección
                                    </p>
                                    <p className="text-[10px] text-slate-300 italic">Tú solicitaste: "{ins.comentario_jefe}"</p>
                                  </div>
                                )}
                                <p className="text-[10px] font-bold text-white/60 uppercase tracking-tighter">¿La documentación cumple los requisitos?</p>
                                
                                <div className="grid grid-cols-2 gap-3">
                                  <button onClick={() => gestionarVeredicto(ins.id, 'completada')} className="flex items-center justify-center gap-2 py-3 bg-green-600 hover:bg-green-500 text-white rounded-xl font-black text-[10px] uppercase transition-all">
                                    <CheckCircle size={14} /> APROBAR
                                  </button>
                                  <button onClick={() => setMostrandoInputRechazo(ins.id)} className="flex items-center justify-center gap-2 py-3 bg-red-600 hover:bg-red-500 text-white rounded-xl font-black text-[10px] uppercase transition-all">
                                    <XCircle size={14} /> RECHAZAR
                                  </button>
                                </div>

                                {mostrandoInputRechazo === ins.id && (
                                  <div className="space-y-3 pt-4 border-t border-white/10 animate-in slide-in-from-top-2">
                                    <textarea 
                                      className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white text-xs outline-none focus:border-red-600"
                                      placeholder="Indique los errores o faltantes..."
                                      value={comentarioRechazo}
                                      onChange={(e) => setComentarioRechazo(e.target.value)}
                                    />
                                    <button onClick={() => gestionarVeredicto(ins.id, 'rechazada')} className="w-full py-2 bg-white text-[#121212] font-black text-[10px] uppercase rounded-lg">
                                      ENVIAR CORRECCIÓN
                                    </button>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="bg-slate-100 p-6 rounded-3xl border border-slate-200">
                                 <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Estado Actual:</p>
                                 <div className="flex items-center gap-2 font-black text-[#121212] uppercase text-sm">
                                    {ins.estado === 'completada' ? <CheckCircle className="text-green-600" /> : (ins.estado === 'rechazada' ? <XCircle className="text-red-600" /> : <Clock className="text-slate-400" />)}
                                    {ins.estado}
                                 </div>
                                 {ins.comentario_jefe && (
                                   <div className="mt-4 pt-4 border-t border-slate-200">
                                     <p className="text-[10px] font-black text-red-600 uppercase mb-1 flex items-center gap-1"><MessageSquare size={12}/> Su Observación:</p>
                                     <p className="text-xs text-slate-500 italic">"{ins.comentario_jefe}"</p>
                                   </div>
                                 )}
                              </div>
                            )}
                          </div>

                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Inspecciones;