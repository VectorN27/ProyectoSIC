import { useEffect, useState } from 'react';
import { supabase } from '../lib/supbaseClient';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import NuevoInspector from './NuevoInspector';
import Inspecciones from './Inspecciones';
import VistaInspector from './VistaInspector';
import Notificaciones from './Notificaciones';

import { 
  ClipboardList, 
  LayoutDashboard, 
  Shield,
  PieChart as PieIcon,
  BarChart3,
  CalendarDays,
  ArrowRight,
  Activity,
  Bell // <-- IMPORTAMOS LA CAMPANA
} from 'lucide-react';

import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';

interface DashboardProps { vista?: string; }

const Dashboard = ({ vista = 'principal' }: DashboardProps) => {
  const [rol, setRol] = useState<string | null>(null);
  const [nombre, setNombre] = useState<string>('');
  const [loading, setLoading] = useState(true);
  
  const [estadisticas, setEstadisticas] = useState({ total: 0, enCurso: 0, finalizadas: 0 });
  const [datosEstado, setDatosEstado] = useState<any[]>([]);
  const [datosPrioridad, setDatosPrioridad] = useState<any[]>([]);
  
  // NUEVO ESTADO: Conteo de notificaciones no leídas
  const [notificacionesNoLeidas, setNotificacionesNoLeidas] = useState(0);

  const navigate = useNavigate();

  const COLORES_ESTADO = {
    pendiente: '#94a3b8',
    revision: '#3b82f6',
    completada: '#22c55e',
    rechazada: '#ef4444'
  };

  const horaActual = new Date().getHours();
  const saludo = horaActual < 12 ? 'Buenos días' : horaActual < 19 ? 'Buenas tardes' : 'Buenas noches';
  const fechaActual = new Intl.DateTimeFormat('es-VE', { 
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
  }).format(new Date());

  useEffect(() => {
    const inicializarDashboard = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate('/'); return; }

      const { data: perfil } = await supabase.from('perfiles').select('rol, nombre_completo').eq('id', session.user.id).single();
      
      if (perfil) { 
        setRol(perfil.rol); 
        setNombre(perfil.nombre_completo); 
        await calcularEstadisticas(perfil.rol, session.user.id);
        await obtenerNotificacionesNoLeidas(session.user.id); // <-- LLAMAMOS AL CONTEO
      }
      setLoading(false);
    };
    inicializarDashboard();
  }, [navigate, vista]);

  // NUEVA FUNCIÓN: Obtiene la cantidad exacta de avisos sin leer
  const obtenerNotificacionesNoLeidas = async (userId: string) => {
    const { count, error } = await supabase
      .from('notificaciones')
      .select('*', { count: 'exact', head: true }) // head: true hace que sea súper rápido porque no descarga los textos, solo cuenta
      .eq('usuario_id', userId)
      .eq('leida', false);

    if (!error && count !== null) {
      setNotificacionesNoLeidas(count);
    }
  };

  const calcularEstadisticas = async (rolUsuario: string, userId: string) => {
    try {
      let dataCruda: any[] = [];
      if (rolUsuario === 'inspector_jefe') {
        const { data } = await supabase.from('inspecciones').select('estado, prioridad');
        dataCruda = data || [];
      } else {
        const { data } = await supabase.from('inspeccion_inspectores').select('inspecciones(estado, prioridad)').eq('inspector_id', userId);
        dataCruda = data ? data.map((item: any) => item.inspecciones) : [];
      }

      const total = dataCruda.length;
      const finalizadas = dataCruda.filter(i => i && i.estado === 'completada').length;
      const enCurso = total - finalizadas;
      setEstadisticas({ total, enCurso, finalizadas });

      const conteoEstados = { pendiente: 0, revision: 0, completada: 0, rechazada: 0 };
      dataCruda.forEach(item => {
        if (item && item.estado) conteoEstados[item.estado as keyof typeof conteoEstados] = (conteoEstados[item.estado as keyof typeof conteoEstados] || 0) + 1;
      });

      setDatosEstado([
        { name: 'Pendientes', value: conteoEstados.pendiente, color: COLORES_ESTADO.pendiente },
        { name: 'En Revisión', value: conteoEstados.revision, color: COLORES_ESTADO.revision },
        { name: 'Completadas', value: conteoEstados.completada, color: COLORES_ESTADO.completada },
        { name: 'Rechazadas', value: conteoEstados.rechazada, color: COLORES_ESTADO.rechazada },
      ].filter(item => item.value > 0));

      const conteoPrioridad = { baja: 0, media: 0, alta: 0 };
      dataCruda.forEach(item => {
        if (item && item.prioridad) conteoPrioridad[item.prioridad as keyof typeof conteoPrioridad] = (conteoPrioridad[item.prioridad as keyof typeof conteoPrioridad] || 0) + 1;
      });

      setDatosPrioridad([
        { name: 'Baja', cantidad: conteoPrioridad.baja },
        { name: 'Media', cantidad: conteoPrioridad.media },
        { name: 'Alta', cantidad: conteoPrioridad.alta },
      ]);
    } catch (error) {
      console.error("Error al calcular estadísticas:", error);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-slate-200 border-t-red-600 rounded-full animate-spin"></div>
        <p className="text-xs font-black uppercase tracking-widest text-slate-400 animate-pulse">Iniciando Sistema...</p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f4f4f5]">
      <Sidebar rol={rol} />
      <main className="flex-1 ml-64 p-8 md:p-12 overflow-x-hidden">
        {(() => {
          switch (vista) {
            case 'nuevo': return <NuevoInspector />;
            case 'inspecciones': return rol === 'inspector_jefe' ? <Inspecciones /> : <VistaInspector />;
            case 'notificaciones': return <Notificaciones />;
            case 'perfil': return <div className="text-2xl font-bold">Perfil de {nombre}</div>;
            default: return (
              <div className="animate-in fade-in duration-700 max-w-[1400px] mx-auto space-y-10">
                
                {/* HEADER DINÁMICO */}
                <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 bg-white p-8 rounded-[2rem] shadow-sm border border-slate-200/60">
                  <div>
                    <div className="flex items-center gap-2 text-slate-500 font-bold text-[10px] tracking-[2px] uppercase mb-3">
                      <CalendarDays size={14} className="text-red-600" />
                      <span className="capitalize">{fechaActual}</span>
                    </div>
                    <h1 className="text-4xl font-black text-[#121212] tracking-tighter">
                      {saludo}, <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-red-800">{nombre.split(' ')[0]}</span>
                    </h1>
                    <p className="text-slate-500 font-medium mt-1">
                      {rol === 'inspector_jefe' ? 'Aquí tienes el resumen operativo de la institución.' : 'Aquí tienes el resumen de tus asignaciones actuales.'}
                    </p>
                  </div>
                  
                  {/* ZONA DE ACCIONES (Campana + Botón) */}
                  <div className="flex items-center gap-4">
                    
                    {/* BOTÓN DE NOTIFICACIONES */}
                    <button 
                      onClick={() => navigate('/notificaciones')}
                      className="relative p-3.5 bg-white border border-slate-200 text-slate-600 rounded-2xl hover:bg-slate-50 transition-colors shadow-sm"
                      title="Ver Centro de Avisos"
                    >
                      <Bell size={20} />
                      {notificacionesNoLeidas > 0 && (
                        <span className="absolute -top-2 -right-2 bg-red-600 text-white text-[9px] font-black w-6 h-6 flex items-center justify-center rounded-full border-2 border-white shadow-md animate-bounce">
                          {notificacionesNoLeidas > 99 ? '99+' : notificacionesNoLeidas}
                        </span>
                      )}
                    </button>

                    {/* ACCIÓN RÁPIDA */}
                    <button 
                      onClick={() => navigate('/inspecciones')}
                      className="flex items-center gap-3 bg-[#121212] hover:bg-red-600 text-white px-6 py-3.5 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-lg hover:shadow-red-600/20 group"
                    >
                      <Activity size={16} />
                      Ir al Panel Operativo
                      <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </header>

                {/* TARJETAS SUPERIORES PREMIUM */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <StatCard title={rol === 'inspector_jefe' ? "Volumen Histórico" : "Mis Asignaciones"} value={estadisticas.total} icon={<ClipboardList size={40} />} bg="bg-gradient-to-br from-[#121212] to-slate-900" />
                  <StatCard title="Operaciones en Curso" value={estadisticas.enCurso} icon={<LayoutDashboard size={40} />} bg="bg-gradient-to-br from-red-600 to-red-800" />
                  <StatCard title="Misiones Finalizadas" value={estadisticas.finalizadas} icon={<Shield size={40} />} bg="bg-gradient-to-br from-slate-800 to-slate-900" />
                </div>

                {/* SECCIÓN DE GRÁFICOS REDISEÑADA */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* GRÁFICO 1: BARRAS */}
                  <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-200/60 transition-all hover:shadow-lg">
                    <div className="flex justify-between items-start mb-8">
                      <div className="flex items-center gap-4">
                        <div className="p-3.5 bg-red-50 text-red-600 rounded-2xl"><BarChart3 size={24} /></div>
                        <div>
                          <h3 className="text-lg font-black text-[#121212] tracking-tight">Carga por Prioridad</h3>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Niveles de Urgencia</p>
                        </div>
                      </div>
                    </div>
                    <div className="h-[320px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={datosPrioridad} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11, fontWeight: 800 }} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }} />
                          <RechartsTooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 10px 40px -10px rgba(0,0,0,0.1)', fontWeight: 'bold' }} />
                          <Bar dataKey="cantidad" fill="#121212" radius={[8, 8, 0, 0]} barSize={48} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* GRÁFICO 2: DONUT */}
                  <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-200/60 transition-all hover:shadow-lg">
                    <div className="flex justify-between items-start mb-8">
                      <div className="flex items-center gap-4">
                        <div className="p-3.5 bg-slate-50 text-slate-600 rounded-2xl"><PieIcon size={24} /></div>
                        <div>
                          <h3 className="text-lg font-black text-[#121212] tracking-tight">Estatus Operativo</h3>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Rendimiento Actual</p>
                        </div>
                      </div>
                    </div>
                    <div className="h-[320px] w-full flex items-center justify-center">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={datosEstado} cx="50%" cy="50%" innerRadius={90} outerRadius={130} paddingAngle={5} dataKey="value" stroke="none">
                            {datosEstado.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                          </Pie>
                          <RechartsTooltip contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 10px 40px -10px rgba(0,0,0,0.1)', fontWeight: 'bold' }} itemStyle={{ color: '#121212', fontSize: '12px' }} />
                          <Legend verticalAlign="bottom" height={36} iconType="circle" formatter={(value) => <span className="text-[11px] font-black text-slate-600 uppercase tracking-wider ml-1">{value}</span>} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            );
          }
        })()}
      </main>
    </div>
  );
};

const StatCard = ({ title, value, bg, icon }: any) => (
  <div className={`${bg} text-white p-8 rounded-[2rem] relative overflow-hidden group hover:-translate-y-1.5 transition-all duration-500 shadow-xl shadow-slate-200/50`}>
    <div className="absolute -right-6 -top-6 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-150 group-hover:bg-white/20 transition-all duration-700"></div>
    <div className="absolute right-6 top-6 opacity-20 group-hover:opacity-40 transition-opacity duration-500 group-hover:scale-110">
      {icon}
    </div>
    <div className="relative z-10">
      <p className="text-[10px] font-black uppercase tracking-[3px] text-white/70 mb-4">{title}</p>
      <h3 className="text-5xl font-black tracking-tighter animate-in slide-in-from-bottom-2 duration-700">{value}</h3>
    </div>
  </div>
);

export default Dashboard;