import { useState } from 'react';
import { supabase } from '../lib/supbaseClient';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, ShieldCheck, ArrowRight } from 'lucide-react';
import logoSecretaria from '../assets/Logo.png';
import { Link } from 'react-router-dom';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    
    if (error) {
      alert('Error: ' + error.message);
    } else {
      navigate('/dashboard');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-[#121212]">
      
      {/* SECCIÓN IZQUIERDA: Identidad Institucional */}
      <div className="hidden md:flex md:w-3/5 lg:w-2/3 bg-[#1a1a1a] relative overflow-hidden items-center justify-center p-12">
        {/* Decoración de fondo (Sutiles círculos rojos difuminados) */}
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-red-900/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-red-900/10 rounded-full blur-3xl"></div>

        <div className="relative z-10 text-center">
  {/* Espacio para el Logo */}
  <div className="mb-8 flex justify-center">
    {/* 1. Aumentamos a w-48 y h-48 para que sea mucho más grande y visible */}
    <div className="w-40 h-40 md:w-48 md:h-48 bg-white/10 backdrop-blur-md border border-white/20 rounded-[2rem] flex items-center justify-center shadow-2xl p-2 overflow-hidden relative group">
      
      {/* 2. Le damos bordes redondeados a la imagen para matar las puntas */}
      <img 
        src={logoSecretaria} 
        alt="Logo Oficial SICGG" 
        className="w-full h-full object-contain rounded-3xl transition-transform duration-700 group-hover:scale-105" 
      />
      
      {/* Brillo decorativo detrás del logo */}
      <div className="absolute inset-0 rounded-[2rem] shadow-[inset_0_0_20px_rgba(255,255,255,0.1)] pointer-events-none"></div>
    </div>
  </div>

          {/* Nombre y Slogan */}
          <h1 className="text-4xl lg:text-5xl font-black text-white tracking-tighter mb-4">
            SECRETARÍA DE <span className="text-red-600">INSPECCIÓN</span>
          </h1>
          <div className="h-1 w-24 bg-red-600 mx-auto mb-6"></div>
          <p className="text-slate-400 text-lg lg:text-xl font-light tracking-widest uppercase">
            Control y Gestión de Gobierno
          </p>
        </div>

        {/* Marca de agua / Footer izquierdo */}
        <div className="absolute bottom-8 left-8">
          <p className="text-slate-600 text-sm font-medium">ESTADO BOLIVARIANO DE GUÁRICO</p>
        </div>
      </div>

      {/* SECCIÓN DERECHA: Formulario de Acceso */}
      <div className="flex-1 flex items-center justify-center p-6 bg-[#121212] border-l border-white/5">
        <div className="w-full max-w-md">
          <div className="mb-10">
            <h2 className="text-3xl font-bold text-white mb-2">Iniciar Sesión</h2>
            <p className="text-slate-500 text-sm">Ingrese sus credenciales para acceder al sistema.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            {/* Campo Correo */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Correo Institucional</label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-red-500 transition-colors" size={20} />
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#1a1a1a] border border-white/10 text-white pl-12 pr-4 py-4 rounded-xl outline-none focus:border-red-600/50 focus:ring-4 focus:ring-red-600/10 transition-all"
                  placeholder="usuario@guarico.gob.ve"
                />
              </div>
            </div>

            {/* Campo Contraseña */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Contraseña</label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-red-500 transition-colors" size={20} />
                <input 
                  type="password" 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#1a1a1a] border border-white/10 text-white pl-12 pr-4 py-4 rounded-xl outline-none focus:border-red-600/50 focus:ring-4 focus:ring-red-600/10 transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div className="flex justify-end mt-2 mb-4">
  <Link 
    to="/recuperar-clave" 
    className="text-[10px] font-black text-slate-400 hover:text-red-500 uppercase tracking-widest transition-colors"
  >
    ¿Olvidaste tu contraseña?
  </Link>
</div>

            {/* Botón de Acceso */}
            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-red-900/20 flex items-center justify-center gap-2 group disabled:opacity-50"
            >
              {loading ? 'Verificando...' : 'ACCEDER AL SISTEMA'}
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </form>

          <div className="mt-12 text-center">
            <p className="text-slate-600 text-xs uppercase tracking-tighter">
              Sistema Ejecutivo de Información v1.0
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;