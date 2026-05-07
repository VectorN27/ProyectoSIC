import { useState, useEffect } from 'react';
import { supabase } from '../lib/supbaseClient';
import { 
  Save, X, Users, MapPin, Flag, Calendar, 
  ClipboardCheck, AlertCircle, AlignLeft 
} from 'lucide-react';

interface Props { 
  alCerrar: () => void; 
  inspeccionAEditar?: any; 
}

const FormularioInspeccion = ({ alCerrar, inspeccionAEditar }: Props) => {
  const [inspectores, setInspectores] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedInspectors, setSelectedInspectors] = useState<string[]>([]);
  
  const [formData, setFormData] = useState({
    titulo: inspeccionAEditar?.titulo || '',
    descripcion: inspeccionAEditar?.descripcion || '',
    ubicacion: inspeccionAEditar?.ubicacion || '',
    prioridad: inspeccionAEditar?.prioridad || 'media',
    fecha_programada: inspeccionAEditar?.fecha_programada || ''
  });

  useEffect(() => {
    const fetchInspectores = async () => {
      const { data } = await supabase
        .from('perfiles')
        .select('id, nombre_completo')
        .eq('rol', 'inspector');
      setInspectores(data || []);
      
      if (inspeccionAEditar) {
        const { data: asignados } = await supabase
          .from('inspeccion_inspectores')
          .select('inspector_id')
          .eq('inspeccion_id', inspeccionAEditar.id);
        if (asignados) setSelectedInspectors(asignados.map(a => a.inspector_id));
      }
    };
    fetchInspectores();
  }, [inspeccionAEditar]);

  const toggleInspector = (id: string) => {
  setSelectedInspectors((prev) => {
    // Verificamos si el ID ya existe en el array actual
    const isSelected = prev.includes(id);

    if (isSelected) {
      // SI YA ESTÁ: Lo filtramos para ELIMINARLO
      console.log("Quitando inspector con ID:", id);
      return prev.filter((item) => item !== id);
    } else {
      // SI NO ESTÁ: Lo agregamos
      console.log("Agregando inspector con ID:", id);
      return [...prev, id];
    }
  });
};

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  
  if (selectedInspectors.length === 0) {
    alert("ATENCIÓN: Debe asignar al menos un inspector para proceder.");
    return;
  }

  setLoading(true);

  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    // IMPORTANTE: Aseguramos que enviamos un array de UUIDs limpios
    const listaFinal = [...new Set(selectedInspectors)];
    
    // ESTO ES PARA QUE TÚ VEAS EN LA CONSOLA SI SE ESTÁ QUITANDO EL ID
    console.log("Enviando a la DB:", listaFinal);

    if (inspeccionAEditar) {
  // 1. Nos aseguramos de que los IDs sean únicos y válidos
  const listaIdsLimpios = Array.from(new Set(selectedInspectors)).filter(id => id !== null);

  console.log("Enviando IDs a la DB:", listaIdsLimpios);

  const { error } = await supabase.rpc('editar_inspeccion_seguro', {
    p_id: inspeccionAEditar.id,
    p_titulo: formData.titulo,
    p_descripcion: formData.descripcion,
    p_ubicacion: formData.ubicacion,
    p_prioridad: formData.prioridad,
    p_fecha_programada: formData.fecha_programada,
    p_inspectores: listaIdsLimpios 
  });

  if (error) throw error;
} else {
      // MODO CREACIÓN (Ya lo tienes configurado, asegúrate de usar listaFinal)
      const { data: nueva, error: errIns } = await supabase
        .from('inspecciones')
        .insert([{ ...formData, creado_por: user?.id, estado: 'pendiente' }])
        .select().single();
      
      if (errIns) throw errIns;

      const asignaciones = listaFinal.map(insId => ({
        inspeccion_id: nueva.id,
        inspector_id: insId
      }));

      await supabase.from('inspeccion_inspectores').insert(asignaciones);
    }

    alCerrar();
  } catch (error: any) {
    console.error("Error detallado:", error);
    alert("Error de Sistema: " + error.message);
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in duration-300">
      {/* HEADER INSTITUCIONAL */}
      <div className="bg-[#121212] p-10 text-white flex justify-between items-center relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
        <div className="relative z-10 flex items-center gap-4">
          <div className="p-3 bg-red-600 rounded-2xl shadow-lg shadow-red-900/40">
            <ClipboardCheck size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-black uppercase tracking-tight">
              {inspeccionAEditar ? 'Modificar' : 'Emitir'} <span className="text-red-600">Orden de Inspección</span>
            </h2>
            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[3px]">Sistema de Gestión Gubernamental</p>
          </div>
        </div>
        <button onClick={alCerrar} className="relative z-10 p-2 hover:bg-white/5 rounded-full transition-colors text-slate-500 hover:text-white">
          <X size={24} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-12 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* TÍTULO */}
          <div className="col-span-2 space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[2px] flex items-center gap-2">
              <Flag size={14} className="text-red-600" /> Título de la Comisión
            </label>
            <input 
              type="text" required 
              value={formData.titulo}
              className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-red-600/50 font-bold text-[#121212] transition-all"
              placeholder="Ej. Inspección Técnica Comedor Central"
              onChange={(e) => setFormData({...formData, titulo: e.target.value})}
            />
          </div>

          {/* UBICACIÓN */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[2px] flex items-center gap-2">
              <MapPin size={14} className="text-red-600" /> Ubicación / Ente
            </label>
            <input 
              type="text" required 
              value={formData.ubicacion}
              className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-red-600/50 font-bold text-[#121212] transition-all"
              placeholder="Municipio / Institución"
              onChange={(e) => setFormData({...formData, ubicacion: e.target.value})}
            />
          </div>

          {/* FECHA */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[2px] flex items-center gap-2">
              <Calendar size={14} className="text-red-600" /> Fecha Programada
            </label>
            <input 
              type="date" required 
              value={formData.fecha_programada}
              className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-red-600/50 font-bold text-[#121212] cursor-pointer"
              onChange={(e) => setFormData({...formData, fecha_programada: e.target.value})}
            />
          </div>

          {/* PRIORIDAD */}
          <div className="col-span-2 md:col-span-1 space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[2px] flex items-center gap-2">
              <AlertCircle size={14} className="text-red-600" /> Nivel de Prioridad
            </label>
            <div className="flex gap-4">
              {['baja', 'media', 'alta'].map((prio) => (
                <button
                  key={prio}
                  type="button"
                  onClick={() => setFormData({...formData, prioridad: prio})}
                  className={`flex-1 py-3 rounded-xl border-2 text-[10px] font-black uppercase transition-all ${
                    formData.prioridad === prio 
                    ? 'bg-red-600 border-red-600 text-white shadow-lg' 
                    : 'bg-white border-slate-100 text-slate-400 hover:border-red-100'
                  }`}
                >
                  {prio}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* SELECTOR DE EQUIPO */}
        <div className="space-y-4">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-[2px] flex items-center gap-2">
            <Users size={14} className="text-red-600" /> Funcionarios Comisionados (Clic para asignar)
          </label>
          <div className="flex flex-wrap gap-2 p-6 bg-slate-50 rounded-[2rem] border border-dashed border-slate-200 min-h-[100px]">
            {inspectores.length > 0 ? (
              inspectores.map((ins) => {
                // Verificamos si este inspector específico está en la lista de seleccionados
    const estaMarcado = selectedInspectors.includes(ins.id);

    return (
      <button
        key={ins.id}
        type="button" // IMPORTANTE: que sea type button para que no envíe el formulario al hacer clic
        onClick={() => toggleInspector(ins.id)}
        className={`px-5 py-2.5 rounded-xl border-2 transition-all text-[11px] font-black uppercase flex items-center gap-2 ${
          estaMarcado 
            ? 'bg-[#121212] border-[#121212] text-white shadow-xl' 
            : 'bg-white border-slate-200 text-slate-400'
        }`}
      >
        <div className={`w-2 h-2 rounded-full ${estaMarcado ? 'bg-red-600' : 'bg-slate-300'}`}></div>
        {ins.nombre_completo}
      </button>
                );
              })
            ) : (
              <p className="text-[10px] font-bold text-slate-400 uppercase italic">No hay inspectores disponibles para asignar</p>
            )}
          </div>
        </div>

        {/* DESCRIPCIÓN */}
        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-[2px] flex items-center gap-2">
            <AlignLeft size={14} className="text-red-600" /> Descripción y Objetivos de la Inspección
          </label>
          <textarea 
            rows={4} 
            value={formData.descripcion}
            className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-red-600/50 font-medium text-[#121212] resize-none"
            placeholder="Describa detalladamente los puntos a supervisar en esta comisión..."
            onChange={(e) => setFormData({...formData, descripcion: e.target.value})}
          ></textarea>
        </div>

        {/* BOTONES DE ACCIÓN */}
        <div className="flex flex-col md:flex-row gap-4 pt-6 border-t border-slate-100">
          <button 
            type="submit" 
            disabled={loading}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white py-5 rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-red-900/20 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3 text-sm"
          >
            <Save size={20} />
            {loading ? 'REGISTRANDO...' : (inspeccionAEditar ? 'GUARDAR CAMBIOS' : 'EMITIR COMISIÓN')}
          </button>
          <button 
            type="button" 
            onClick={alCerrar}
            className="px-10 py-5 bg-slate-100 text-[#121212] rounded-2xl font-black uppercase tracking-widest hover:bg-slate-200 transition-colors text-sm"
          >
            CANCELAR
          </button>
        </div>
      </form>
    </div>
  );
};

export default FormularioInspeccion;