import { useEffect, useState } from 'react';
import { supabase } from '../lib/supbaseClient';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import NuevoInspector from './NuevoInspector';
import Inspecciones from './Inspecciones';
import VistaInspector from './VistaInspector'; // <-- Importaremos este nuevo componente

import { 
  ClipboardList, 
  LayoutDashboard, 
  Shield, 
  Activity 
} from 'lucide-react';

interface DashboardProps { vista?: string; }

const Dashboard = ({ vista = 'principal' }: DashboardProps) => {
  const [rol, setRol] = useState<string | null>(null);
  const [nombre, setNombre] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate('/'); return; }
      const { data: perfil } = await supabase.from('perfiles').select('rol, nombre_completo').eq('id', session.user.id).single();
      if (perfil) { setRol(perfil.rol); setNombre(perfil.nombre_completo); }
      setLoading(false);
    };
    checkUser();
  }, [navigate]);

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
            
            // LÓGICA DE ROLES EN LA VISTA DE INSPECCIONES
            case 'inspecciones': 
              return rol === 'inspector_jefe' ? <Inspecciones /> : <VistaInspector />;
            
            case 'perfil': return <div className="text-2xl font-bold">Perfil de {nombre}</div>;
            
            default: return (
              <div className="animate-in fade-in duration-500">
                <header className="mb-10">
                  <h1 className="text-3xl font-black text-[#121212] tracking-tight">
                    RESUMEN DE <span className="text-red-600">GESTIÓN</span>
                  </h1>
                  <p className="text-slate-500 font-medium">
                    {rol === 'inspector_jefe' ? `Bienvenido, Inspector Jefe ${nombre}.` : `Bienvenido, Inspector ${nombre}.`}
                  </p>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-white">
                  <StatCard 
                    title={rol === 'inspector_jefe' ? "Total Global" : "Mis Asignaciones"} 
                    value={rol === 'inspector_jefe' ? "42" : "8"} 
                    icon={<ClipboardList size={48} />} 
                    bg="bg-[#121212]" 
                  />
                  <StatCard 
                    title="En Curso" 
                    value="15" 
                    icon={<LayoutDashboard size={48} />} 
                    bg="bg-red-600" 
                  />
                  <StatCard 
                    title="Finalizadas" 
                    value="27" 
                    icon={<Shield size={48} />} 
                    bg="bg-[#1a1a1a]" 
                  />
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
    <h3 className="text-4xl font-black">{value}</h3>
  </div>
);

export default Dashboard;