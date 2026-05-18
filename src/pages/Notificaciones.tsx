import { useEffect, useState } from 'react';
import { supabase } from '../lib/supbaseClient';
import { Bell, CheckCircle, XCircle, FileText, Check } from 'lucide-react';

const Notificaciones = () => {
  const [notificaciones, setNotificaciones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotificaciones();
  }, []);

  const fetchNotificaciones = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const { data, error } = await supabase
      .from('notificaciones')
      .select('*')
      .eq('usuario_id', session.user.id)
      .order('creado_en', { ascending: false });

    if (!error) setNotificaciones(data || []);
    setLoading(false);
  };

  const marcarComoLeida = async (id: string) => {
    await supabase.from('notificaciones').update({ leida: true }).eq('id', id);
    setNotificaciones(notificaciones.map(n => n.id === id ? { ...n, leida: true } : n));
  };

  const marcarTodasComoLeidas = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    await supabase.from('notificaciones').update({ leida: true }).eq('usuario_id', session.user.id);
    fetchNotificaciones();
  };

  if (loading) return <div className="text-center py-20 font-black animate-pulse text-slate-400">CARGANDO NOTIFICACIONES...</div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-4xl mx-auto">
      <header className="flex justify-between items-end border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-3xl font-black text-[#121212] tracking-tighter uppercase">Centro de <span className="text-red-600">Avisos</span></h1>
          <p className="text-slate-500 font-bold text-[10px] tracking-[2px] uppercase">Historial de Notificaciones</p>
        </div>
        <button onClick={marcarTodasComoLeidas} className="text-[10px] font-black text-slate-500 hover:text-red-600 uppercase tracking-widest transition-colors flex items-center gap-2">
          <Check size={14} /> Marcar todas como leídas
        </button>
      </header>

      {notificaciones.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
          <Bell size={32} className="mx-auto text-slate-300 mb-4" />
          <p className="font-bold text-slate-400 uppercase tracking-widest text-xs">No tienes notificaciones pendientes</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notificaciones.map((notif) => (
            <div 
              key={notif.id} 
              className={`p-6 rounded-2xl flex items-start justify-between gap-4 transition-all shadow-sm border ${
                notif.leida ? 'bg-white border-slate-100 opacity-70' : 'bg-[#121212] border-[#121212] text-white shadow-xl translate-y-[-2px]'
              }`}
            >
              <div className="flex gap-4">
                <div className="mt-1">
                  {notif.tipo === 'aprobada' && <CheckCircle className="text-green-500" size={24} />}
                  {notif.tipo === 'rechazada' && <XCircle className="text-red-500" size={24} />}
                  {notif.tipo === 'revision' && <FileText className="text-blue-500" size={24} />}
                </div>
                <div>
                  <h3 className={`font-black uppercase text-sm mb-1 ${notif.leida ? 'text-[#121212]' : 'text-white'}`}>{notif.titulo}</h3>
                  <p className={`text-xs font-medium leading-relaxed ${notif.leida ? 'text-slate-600' : 'text-slate-300'}`}>{notif.mensaje}</p>
                  <p className={`text-[9px] font-bold uppercase tracking-widest mt-3 ${notif.leida ? 'text-slate-400' : 'text-slate-500'}`}>
                    {new Date(notif.creado_en).toLocaleString()}
                  </p>
                </div>
              </div>
              {!notif.leida && (
                <button onClick={() => marcarComoLeida(notif.id)} className="shrink-0 p-2 bg-white/10 hover:bg-red-600 rounded-xl text-white transition-colors" title="Marcar como leída">
                  <Check size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notificaciones;