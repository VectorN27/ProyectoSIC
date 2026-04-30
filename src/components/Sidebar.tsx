import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, ClipboardList, Bell, User, UserPlus, LogOut, Shield } from 'lucide-react';
import { supabase } from '../lib/supbaseClient';

interface SidebarProps {
  rol: string | null;
}

const Sidebar = ({ rol }: SidebarProps) => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  return (
    <div className="w-64 h-screen bg-[#121212] text-slate-400 flex flex-col border-r border-white/5 fixed left-0 top-0 z-50">
      <div className="p-8 mb-4 flex items-center gap-3">
        <div className="p-2 bg-red-600 rounded-lg shadow-lg shadow-red-900/20">
          <Shield size={20} className="text-white" />
        </div>
        <h2 className="text-xl font-black text-white tracking-tighter">SIG<span className="text-red-600">OV</span></h2>
      </div>

      <nav className="flex-1 px-4 space-y-1">
        <NavItem icon={<LayoutDashboard size={20}/>} label="Dashboard" onClick={() => navigate('/dashboard')} />
        <NavItem icon={<ClipboardList size={20}/>} label="Inspecciones" onClick={() => navigate('/inspecciones')} />
        <NavItem icon={<Bell size={20}/>} label="Notificaciones" onClick={() => navigate('/notificaciones')} />
        <NavItem icon={<User size={20}/>} label="Mi Perfil" onClick={() => navigate('/perfil')} />

        {rol === 'inspector_jefe' && (
          <div className="pt-6 mt-6 border-t border-white/5">
            <p className="text-[10px] font-bold text-slate-600 mb-4 px-4 uppercase tracking-[2px]">Administración</p>
            <NavItem 
              icon={<UserPlus size={20}/>} 
              label="Gestión de Personal" 
              onClick={() => navigate('/nuevo-inspector')} 
            />
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-white/5">
        <button 
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium hover:bg-red-600/10 hover:text-red-500 rounded-xl transition-all group"
        >
          <LogOut size={20} className="group-hover:-translate-x-1 transition-transform" /> 
          Cerrar Sesión
        </button>
      </div>
    </div>
  );
};

const NavItem = ({ icon, label, onClick }: { icon: any, label: string, onClick: () => void }) => (
  <button 
    onClick={onClick}
    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium hover:bg-[#1a1a1a] hover:text-white rounded-xl transition-all border border-transparent hover:border-white/5"
  >
    {icon} {label}
  </button>
);

export default Sidebar;