import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supbaseClient';
import { Clipboard, Clock, MapPin, AlertCircle } from 'lucide-react';

const VistaInspector = () => {
  const [misInspecciones, setMisInspecciones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMisAsignaciones();
  }, []);

  const fetchMisAsignaciones = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    // Consultamos la tabla puente filtrando por el ID del inspector logueado
    const { data, error } = await supabase
      .from('inspeccion_inspectores')
      .select(`
        inspecciones (
          id,
          titulo,
          ubicacion,
          fecha_programada,
          prioridad,
          estado,
          descripcion
        )
      `)
      .eq('inspector_id', session?.user.id);

    if (data) {
      // Limpiamos la respuesta para tener un array simple de inspecciones
      setMisInspecciones(data.map(item => item.inspecciones));
    }
    setLoading(false);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <header>
        <h1 className="text-3xl font-black text-[#121212] uppercase tracking-tighter">
          Mis <span className="text-red-600">Comisiones</span>
        </h1>
        <p className="text-slate-500 font-bold text-[10px] tracking-[2px] uppercase">Órdenes de inspección asignadas a su cargo</p>
      </header>

      {loading ? (
        <div className="py-20 text-center text-slate-400 font-bold uppercase animate-pulse">Sincronizando con el servidor...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {misInspecciones.map((ins) => (
            <div key={ins.id} className="bg-[#1a1a1a] rounded-[2rem] p-8 shadow-2xl border border-white/5 hover:border-red-600/30 transition-all group">
              <div className="flex justify-between items-start mb-6">
                <div className={`p-3 rounded-2xl ${ins.prioridad === 'alta' ? 'bg-red-600' : 'bg-slate-800'}`}>
                  <Clipboard className="text-white" size={20} />
                </div>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest bg-black/30 px-3 py-1 rounded-lg">
                  {ins.estado}
                </span>
              </div>
              
              <h3 className="text-white font-black text-xl uppercase leading-tight mb-2 group-hover:text-red-500 transition-colors">
                {ins.titulo}
              </h3>
              
              <div className="space-y-3 mt-6">
                <div className="flex items-center gap-3 text-slate-400">
                  <MapPin size={14} className="text-red-600" />
                  <span className="text-[11px] font-bold uppercase">{ins.ubicacion}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-400">
                  <Clock size={14} className="text-red-600" />
                  <span className="text-[11px] font-bold uppercase">Programada: {ins.fecha_programada}</span>
                </div>
              </div>

              <button className="w-full mt-8 py-4 bg-white/5 hover:bg-red-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-[2px] transition-all border border-white/10 hover:border-red-600">
                Iniciar Reporte
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default VistaInspector;