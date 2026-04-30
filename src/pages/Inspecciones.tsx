import { useEffect, useState } from 'react';
import { supabase } from '../lib/supbaseClient';
import { Plus, Search, Filter, MoreVertical, Users, MapPin } from 'lucide-react';
import FormularioInspeccion from '../components/FormularioInspeccion';

const Inspecciones = () => {
  const [inspecciones, setInspecciones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [mostrandoForm, setMostrandoForm] = useState(false);

  useEffect(() => {
    fetchInspecciones();
  }, []);

  const fetchInspecciones = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('inspecciones')
        .select(`
          *,
          inspeccion_inspectores (
            perfiles (nombre_completo)
          )
        `)
        .order('fecha_creacion', { ascending: false });

      if (error) throw error;
      setInspecciones(data || []);
    } catch (error: any) {
      console.error("Error:", error.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusStyles = (estado: string) => {
    switch (estado) {
      case 'completada': return 'bg-green-100 text-green-800 border-green-200';
      case 'en_progreso': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'pendiente': return 'bg-red-50 text-red-700 border-red-100';
      default: return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  if (mostrandoForm) {
    return <FormularioInspeccion alCerrar={() => { setMostrandoForm(false); fetchInspecciones(); }} />;
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header Estilo Gubernamental */}
      <div className="flex flex-col md:flex-row justify-between items-end gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-4xl font-black text-[#121212] tracking-tighter uppercase">
            Control de <span className="text-red-600">Inspecciones</span>
          </h1>
          <p className="text-slate-500 font-bold text-[10px] tracking-[3px] uppercase mt-1">
            Secretaría de Inspección y Gestión de Gobierno
          </p>
        </div>
        <button 
          onClick={() => setMostrandoForm(true)}
          className="bg-red-600 hover:bg-red-700 text-white px-8 py-3 rounded-xl font-black shadow-lg shadow-red-900/20 transition-all active:scale-95 flex items-center gap-2"
        >
          <Plus size={20} strokeWidth={3} /> NUEVA ASIGNACIÓN
        </button>
      </div>

      {/* Buscador Oscuro */}
      <div className="bg-[#1a1a1a] p-4 rounded-2xl flex flex-col md:flex-row gap-4 shadow-2xl">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
          <input 
            type="text" 
            placeholder="Filtrar por ente, ubicación o funcionario..." 
            className="w-full pl-12 pr-4 py-3 bg-[#121212] border border-white/5 rounded-xl text-white outline-none focus:border-red-600/50 transition-all placeholder:text-slate-600"
          />
        </div>
        <button className="px-6 py-3 border border-white/10 rounded-xl flex items-center gap-2 text-slate-400 hover:bg-white/5 transition-colors font-bold text-xs uppercase tracking-widest">
          <Filter size={16} /> Filtros Avanzados
        </button>
      </div>

      {/* Tabla Ejecutiva */}
      <div className="bg-white rounded-2xl shadow-2xl shadow-black/5 border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#121212] text-white">
              <tr>
                <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-widest">Detalles de Gestión</th>
                <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-widest">Equipo Comisionado</th>
                <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-widest text-center">Estado</th>
                <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-widest text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-20 text-center"><div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto"></div></td>
                </tr>
              ) : inspecciones.map((ins) => (
                <tr key={ins.id} className="hover:bg-slate-50/80 transition-colors group">
                  <td className="px-6 py-6">
                    <p className="font-black text-[#121212] text-lg uppercase tracking-tight leading-none mb-1">{ins.titulo}</p>
                    <div className="flex items-center gap-1 text-slate-400 text-xs font-bold uppercase tracking-tighter">
                      <MapPin size={12} className="text-red-600" /> {ins.ubicacion}
                    </div>
                  </td>
                  <td className="px-6 py-6">
                    <div className="flex flex-wrap gap-2">
                      {ins.inspeccion_inspectores?.map((rel: any, idx: number) => (
                        <span key={idx} className="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200 text-[#121212] px-3 py-1 rounded-lg text-[11px] font-black uppercase">
                          <Users size={12} className="text-red-600" /> {rel.perfiles.nombre_completo}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-6 text-center">
                    <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase border ${getStatusStyles(ins.estado)}`}>
                      {ins.estado}
                    </span>
                  </td>
                  <td className="px-6 py-6 text-center">
                    <button className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"><MoreVertical size={20} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Inspecciones;