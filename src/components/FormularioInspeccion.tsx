import { useState, useEffect } from 'react';
import { supabase } from '../lib/supbaseClient';
import { Save, X, Users, MapPin, Flag, CheckCircle2, UserPlus, ClipboardCheck } from 'lucide-react';

interface Props { alCerrar: () => void; }

const FormularioInspeccion = ({ alCerrar }: Props) => {
  const [inspectores, setInspectores] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedInspectors, setSelectedInspectors] = useState<string[]>([]);
  const [formData, setFormData] = useState({ titulo: '', descripcion: '', ubicacion: '', prioridad: 'media' });

  useEffect(() => {
    const fetchInspectores = async () => {
      const { data } = await supabase.from('perfiles').select('id, nombre_completo').eq('rol', 'inspector');
      setInspectores(data || []);
    };
    fetchInspectores();
  }, []);

  const toggleInspector = (id: string) => {
    setSelectedInspectors(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedInspectors.length === 0) { alert("ASIGNE AL MENOS UN FUNCIONARIO"); return; }
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: newIns, error: insError } = await supabase.from('inspecciones').insert([{ ...formData, creado_por: user?.id, estado: 'pendiente' }]).select().single();
      if (insError) throw insError;
      if (newIns) {
        const asignaciones = selectedInspectors.map(insId => ({ inspeccion_id: newIns.id, inspector_id: insId }));
        await supabase.from('inspeccion_inspectores').insert(asignaciones);
      }
      alCerrar();
    } catch (error: any) { alert(error.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in duration-300">
      <div className="bg-[#121212] p-10 text-white flex justify-between items-center relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
        <div className="relative z-10 flex items-center gap-4">
          <div className="p-3 bg-red-600 rounded-2xl shadow-lg shadow-red-900/40"><ClipboardCheck size={28} /></div>
          <div>
            <h2 className="text-2xl font-black uppercase tracking-tight">Nueva Orden de <span className="text-red-600">Inspección</span></h2>
            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[3px]">Emisión de comisión oficial</p>
          </div>
        </div>
        <button onClick={alCerrar} className="relative z-10 p-2 hover:bg-white/5 rounded-full transition-colors text-slate-500 hover:text-white"><X size={24} /></button>
      </div>

      <form onSubmit={handleSubmit} className="p-12 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="col-span-2 space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[2px] flex items-center gap-2"><Flag size={14} className="text-red-600" /> Título de la Comisión</label>
            <input type="text" required className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-red-600/50 font-bold" placeholder="Ej. Supervisión de Infraestructura Hospitalaria" onChange={(e) => setFormData({...formData, titulo: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[2px] flex items-center gap-2"><MapPin size={14} className="text-red-600" /> Ubicación del Ente</label>
            <input type="text" required className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-red-600/50 font-bold" placeholder="Municipio / Parroquia" onChange={(e) => setFormData({...formData, ubicacion: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[2px]">Nivel de Prioridad</label>
            <select className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-red-600/50 font-black uppercase text-xs" onChange={(e) => setFormData({...formData, prioridad: e.target.value})}>
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
            </select>
          </div>
        </div>

        <div className="space-y-4">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-[2px] flex items-center gap-2"><UserPlus size={14} className="text-red-600" /> Comisionar Equipo (Selección Múltiple)</label>
          <div className="flex flex-wrap gap-2 p-6 bg-slate-50 rounded-[2rem] border border-dashed border-slate-200">
            {inspectores.map((ins) => {
              const selected = selectedInspectors.includes(ins.id);
              return (
                <button key={ins.id} type="button" onClick={() => toggleInspector(ins.id)} className={`flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 transition-all text-[11px] font-black uppercase ${selected ? 'bg-[#121212] border-[#121212] text-white shadow-xl scale-105' : 'bg-white border-slate-200 text-slate-400 hover:border-red-600/30 hover:text-red-600'}`}>
                  {selected ? <CheckCircle2 size={14} className="text-red-600" /> : <Users size={14} />} {ins.nombre_completo}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-[2px]">Descripción de Objetivos</label>
          <textarea rows={4} className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-red-600/50 font-medium resize-none" placeholder="Escriba los puntos clave a supervisar..." onChange={(e) => setFormData({...formData, descripcion: e.target.value})}></textarea>
        </div>

        <div className="flex gap-4">
          <button type="submit" disabled={loading} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-5 rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-red-900/20 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3">
            <Save size={20} /> {loading ? 'REGISTRANDO...' : 'EMITIR COMISIÓN'}
          </button>
          <button type="button" onClick={alCerrar} className="px-10 py-5 bg-slate-100 text-[#121212] rounded-2xl font-black uppercase tracking-widest hover:bg-slate-200 transition-colors">CANCELAR</button>
        </div>
      </form>
    </div>
  );
};

export default FormularioInspeccion;