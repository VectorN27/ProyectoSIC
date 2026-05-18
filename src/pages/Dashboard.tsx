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
  BarChart3
} from 'lucide-react';

// IMPORTACIONES DE RECHARTS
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
  
  // NUEVOS ESTADOS PARA LOS GRÁFICOS
  const [datosEstado, setDatosEstado] = useState<any[]>([]);
  const [datosPrioridad, setDatosPrioridad] = useState<any[]>([]);

  const navigate = useNavigate();

  // COLORES CORPORATIVOS PARA LOS GRÁFICOS
  const COLORES_ESTADO = {
    pendiente: '#94a3b8',  // Gris
    revision: '#3b82f6',   // Azul
    completada: '#22c55e', // Verde
    rechazada: '#ef4444'   // Rojo
  };

  useEffect(() => {
    const inicializarDashboard = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate('/'); return; }

      const { data: perfil } = await supabase
        .from('perfiles')
        .select('rol, nombre_completo')
        .eq('id', session.user.id)
        .single();
      
      if (perfil) { 
        setRol(perfil.rol); 
        setNombre(perfil.nombre_completo); 
        await calcularEstadisticas(perfil.rol, session.user.id);
      }
      setLoading(false);
    };

    inicializarDashboard();
  }, [navigate, vista]);

  const calcularEstadisticas = async (rolUsuario: string, userId: string) => {
    try {
      let dataCruda: any[] = [];

      if (rolUsuario === 'inspector_jefe') {
        const { data } = await supabase.from('inspecciones').select('estado, prioridad');
        dataCruda = data || [];
      } else {
        const { data } = await supabase
          .from('inspeccion_inspectores')
          .select('inspecciones(estado, prioridad)')
          .eq('inspector_id', userId);
        
        dataCruda = data ? data.map((item: any) => item.inspecciones) : [];
      }

      // 1. Calcular Tarjetas (StatCards)
      const total = dataCruda.length;
      const finalizadas = dataCruda.filter(i => i.estado === 'completada').length;
      const enCurso = total - finalizadas;
      setEstadisticas({ total, enCurso, finalizadas });

      // 2. Procesar Datos para Gráfico de Anillo (Estados)
      const conteoEstados = { pendiente: 0, revision: 0, completada: 0, rechazada: 0 };
      dataCruda.forEach(item => {
        if (item && item.estado) {
          conteoEstados[item.estado as keyof typeof conteoEstados] = (conteoEstados[item.estado as keyof typeof conteoEstados] || 0) + 1;
        }
      });

      const formatoEstados = [
        { name: 'Pendientes', value: conteoEstados.pendiente, color: COLORES_ESTADO.pendiente },
        { name: 'En Revisión', value: conteoEstados.revision, color: COLORES_ESTADO.revision },
        { name: 'Completadas', value: conteoEstados.completada, color: COLORES_ESTADO.completada },
        { name: 'Rechazadas', value: conteoEstados.rechazada, color: COLORES_ESTADO.rechazada },
      ].filter(item => item.value > 0); // Solo mostramos los que tienen datos
      
      setDatosEstado(formatoEstados);

      // 3. Procesar Datos para Gráfico de Barras (Prioridad)
      const conteoPrioridad = { baja: 0, media: 0, alta: 0 };
      dataCruda.forEach(item => {
        if (item && item.prioridad) {
          conteoPrioridad[item.prioridad as keyof typeof conteoPrioridad] = (conteoPrioridad[item.prioridad as keyof typeof conteoPrioridad] || 0) + 1;
        }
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
    <div className="min-h-screen flex items-center justify-center bg-[#121212]">
      <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f8f9fa]">
      <Sidebar rol={rol} />
      <main className="flex-1 ml-64 p-10">
        {(() => {
          switch (vista) {
            case 'nuevo': return <NuevoInspector />;
            case 'inspecciones': return rol === 'inspector_jefe' ? <Inspecciones /> : <VistaInspector />;
            case 'perfil': return <div className="text-2xl font-bold">Perfil de {nombre}</div>;
            case 'notificaciones': return <Notificaciones />;
            default: return (
              <div className="animate-in fade-in duration-500 max-w-7xl mx-auto">
                <header className="mb-10">
                  <h1 className="text-3xl font-black text-[#121212] tracking-tight">
                    RESUMEN DE <span className="text-red-600">GESTIÓN</span>
                  </h1>
                  <p className="text-slate-500 font-medium">
                    {rol === 'inspector_jefe' ? `Bienvenido, Inspector Jefe ${nombre}.` : `Bienvenido, Inspector ${nombre}.`}
                  </p>
                </header>

                {/* TARJETAS SUPERIORES */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-white mb-10">
                  <StatCard title={rol === 'inspector_jefe' ? "Total Global" : "Mis Asignaciones"} value={estadisticas.total} icon={<ClipboardList size={48} />} bg="bg-[#121212]" />
                  <StatCard title="En Curso" value={estadisticas.enCurso} icon={<LayoutDashboard size={48} />} bg="bg-red-600" />
                  <StatCard title="Finalizadas" value={estadisticas.finalizadas} icon={<Shield size={48} />} bg="bg-[#1a1a1a]" />
                </div>

                {/* SECCIÓN DE GRÁFICOS */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  
                  {/* GRÁFICO 1: BARRAS (Prioridad) */}
                  <div className="bg-white p-8 rounded-3xl shadow-xl shadow-black/5 border border-slate-100">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="p-3 bg-red-50 text-red-600 rounded-xl"><BarChart3 size={24} /></div>
                      <div>
                        <h3 className="text-lg font-black text-[#121212] uppercase tracking-tight">Carga por Prioridad</h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Distribución de Urgencia</p>
                      </div>
                    </div>
                    <div className="h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={datosPrioridad} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 700 }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                          <RechartsTooltip 
                            cursor={{ fill: '#f8fafc' }}
                            contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                          />
                          <Bar dataKey="cantidad" fill="#121212" radius={[6, 6, 0, 0]} barSize={40} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* GRÁFICO 2: DONUT (Estados) */}
                  <div className="bg-white p-8 rounded-3xl shadow-xl shadow-black/5 border border-slate-100">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="p-3 bg-slate-100 text-slate-600 rounded-xl"><PieIcon size={24} /></div>
                      <div>
                        <h3 className="text-lg font-black text-[#121212] uppercase tracking-tight">Estatus Operativo</h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Rendimiento Actual</p>
                      </div>
                    </div>
                    <div className="h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={datosEstado}
                            cx="50%"
                            cy="50%"
                            innerRadius={80}
                            outerRadius={110}
                            paddingAngle={5}
                            dataKey="value"
                            stroke="none"
                          >
                            {datosEstado.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <RechartsTooltip 
                            contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                            itemStyle={{ color: '#121212' }}
                          />
                          <Legend 
                            verticalAlign="bottom" 
                            height={36} 
                            iconType="circle"
                            formatter={(value) => <span className="text-xs font-bold text-slate-600 uppercase ml-1">{value}</span>}
                          />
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
  <div className={`${bg} p-8 rounded-2xl shadow-xl shadow-black/5 relative overflow-hidden group hover:scale-[1.02] transition-transform cursor-default`}>
    <div className="absolute right-[-5%] top-[-5%] opacity-10 group-hover:scale-110 transition-transform duration-500">
      {icon}
    </div>
    <p className="text-xs font-bold uppercase tracking-widest opacity-70 mb-2">{title}</p>
    <h3 className="text-5xl font-black animate-in slide-in-from-bottom-2">{value}</h3>
  </div>
);

export default Dashboard;