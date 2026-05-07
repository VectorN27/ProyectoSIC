import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supbaseClient';
import { 
  Plus, Search, Filter, MoreVertical, Users, 
  MapPin, Trash2, Edit3, Calendar, ChevronDown, ChevronUp, Eye 
} from 'lucide-react';
import FormularioInspeccion from '../components/FormularioInspeccion';

const Inspecciones = () => {
  const [inspecciones, setInspecciones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [mostrandoForm, setMostrandoForm] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [expandirFila, setExpandirFila] = useState<string | null>(null);
  
  const [inspeccionSeleccionada, setInspeccionSeleccionada] = useState<any>(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [filtroFecha, setFiltroFecha] = useState('');

  useEffect(() => {
    getRoleAndData();
  }, []);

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

  const eliminarInspeccion = async (id: string) => {
    if (window.confirm("¿ELIMINAR ESTA ORDEN DE INSPECCIÓN?")) {
      await supabase.from('inspecciones').delete().eq('id', id);
      fetchInspecciones();
    }
  };

  const inspeccionesFiltradas = inspecciones.filter(ins => {
    const coincideBusqueda = ins.titulo.toLowerCase().includes(busqueda.toLowerCase()) || ins.ubicacion.toLowerCase().includes(busqueda.toLowerCase());
    const coincideEstado = filtroEstado === 'todos' || ins.estado === filtroEstado;
    const coincideFecha = !filtroFecha || ins.fecha_programada === filtroFecha;
    return coincideBusqueda && coincideEstado && coincideFecha;
  });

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

      {/* Barra de Filtros */}
      <div className="bg-[#1a1a1a] p-4 rounded-2xl flex flex-col lg:flex-row gap-4 shadow-2xl">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
          <input type="text" placeholder="Buscar..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="w-full pl-12 pr-4 py-3 bg-[#121212] border border-white/5 rounded-xl text-white outline-none focus:border-red-600/50 font-bold text-sm" />
        </div>
        <input type="date" value={filtroFecha} onChange={(e) => setFiltroFecha(e.target.value)} className="bg-[#121212] text-slate-400 border border-white/10 px-4 py-3 rounded-xl outline-none font-bold text-xs uppercase cursor-pointer" />
      </div>

      {/* Tabla Dinámica */}
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-[#121212] text-white text-[10px] uppercase tracking-widest font-black">
            <tr>
              <th className="px-6 py-5">Información</th>
              <th className="px-6 py-5 text-center">Programación</th>
              <th className="px-6 py-5 text-center">Prioridad</th>
              <th className="px-6 py-5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {inspeccionesFiltradas.map((ins) => (
              <React.Fragment key={ins.id}>
                <tr className={`group transition-colors ${expandirFila === ins.id ? 'bg-slate-50' : 'hover:bg-slate-50/80'}`}>
                  <td className="px-6 py-6">
                    <p className="font-black text-[#121212] text-lg uppercase tracking-tight leading-none mb-1">{ins.titulo}</p>
                    <p className="text-slate-400 text-[11px] font-bold uppercase flex items-center gap-1"><MapPin size={12} className="text-red-600" /> {ins.ubicacion}</p>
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
                      <button onClick={() => setExpandirFila(expandirFila === ins.id ? null : ins.id)} className="p-2 bg-slate-100 text-slate-600 hover:bg-red-600 hover:text-white rounded-lg transition-all shadow-sm">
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
                {/* FILA EXPANDIBLE: VISTA COMPLETA */}
                {expandirFila === ins.id && (
                  <tr className="bg-slate-50 animate-in slide-in-from-top-2 duration-300">
                    <td colSpan={4} className="px-12 py-8 border-l-4 border-red-600">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
                        <div className="space-y-4">
                          <h4 className="text-[10px] font-black text-red-600 uppercase tracking-widest">Descripción de la Tarea</h4>
                          <p className="text-slate-700 leading-relaxed font-medium">{ins.descripcion || 'Sin descripción detallada.'}</p>
                        </div>
                        <div className="space-y-4">
                          <h4 className="text-[10px] font-black text-red-600 uppercase tracking-widest">Personal Comisionado</h4>
                          <div className="flex flex-wrap gap-2">
                            {ins.inspeccion_inspectores?.map((rel: any, i: number) => (
                              <span key={i} className="bg-white border border-slate-200 px-3 py-1.5 rounded-xl font-bold text-[#121212] flex items-center gap-2 shadow-sm text-xs">
                                <Users size={12} className="text-red-600" /> {rel.perfiles.nombre_completo}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Inspecciones;