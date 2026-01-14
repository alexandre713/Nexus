
import React, { useState, useCallback } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAppContext } from '../context/AppContext';
import { CommandPalette } from './CommandPalette';
import Breadcrumbs from './Breadcrumbs';
import { 
  LayoutDashboard, DollarSign, AlertOctagon, FileText, Database, LogOut, Menu, X, Hexagon, Settings, Sliders, Activity, BrainCircuit, Sun, Moon, LucideIcon
} from 'lucide-react';

interface SidebarLinkProps {
  to: string;
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  end?: boolean;
}

const SidebarLink: React.FC<SidebarLinkProps> = ({ to, icon: Icon, label, onClick, end = false }) => (
  <NavLink
    to={to}
    end={end}
    onClick={onClick}
    className={({ isActive }) =>
      `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
        isActive 
          ? 'bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 font-bold' 
          : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
      }`
    }
  >
    <Icon size={20} className="shrink-0" />
    <span>{label}</span>
  </NavLink>
);

const Layout: React.FC = () => {
  const { logout } = useAuth();
  const { currentOsc, theme, toggleTheme } = useAppContext();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const navigate = useNavigate();

  const handleLogout = useCallback((): void => {
    logout();
    navigate('/login');
  }, [logout, navigate]);

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      <CommandPalette />
      
      {/* Sidebar Desktop */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-white/5 transform transition-transform duration-300 lg:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-20 flex items-center px-6 border-b dark:border-white/5">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-slate-900 dark:bg-white rounded-xl flex items-center justify-center">
               <Hexagon size={24} className="text-white dark:text-slate-900" />
             </div>
             <h1 className="text-xl font-bold dark:text-white">Nexos<span className="text-sky-500">.</span></h1>
          </div>
        </div>

        <div className="p-4 space-y-8 overflow-y-auto h-[calc(100vh-160px)] custom-scrollbar">
           <div>
             <p className="px-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Principal</p>
             <div className="space-y-1">
               <SidebarLink to="/" icon={LayoutDashboard} label="Dashboard" end onClick={() => setIsMobileMenuOpen(false)} />
               <SidebarLink to="/analise-osc" icon={Activity} label="Análise Estratégica" onClick={() => setIsMobileMenuOpen(false)} />
               <SidebarLink to="/auditoria-ia" icon={BrainCircuit} label="Auditoria IA" onClick={() => setIsMobileMenuOpen(false)} />
             </div>
           </div>

           <div>
             <p className="px-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Operacional</p>
             <div className="space-y-1">
               <SidebarLink to="/dados-osc" icon={Sliders} label="Cadastros OSC" onClick={() => setIsMobileMenuOpen(false)} />
               <SidebarLink to="/movimentacao" icon={DollarSign} label="Lançamentos" onClick={() => setIsMobileMenuOpen(false)} />
               <SidebarLink to="/analise-glosa" icon={AlertOctagon} label="Gestão de Glosas" onClick={() => setIsMobileMenuOpen(false)} />
             </div>
           </div>

           <div>
             <p className="px-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Admin</p>
             <div className="space-y-1">
               <SidebarLink to="/relatorios" icon={FileText} label="Relatórios (RP-10)" onClick={() => setIsMobileMenuOpen(false)} />
               <SidebarLink to="/configuracoes" icon={Settings} label="Configurações" onClick={() => setIsMobileMenuOpen(false)} />
               <SidebarLink to="/backup" icon={Database} label="Backup" onClick={() => setIsMobileMenuOpen(false)} />
             </div>
           </div>
        </div>

        <div className="absolute bottom-0 w-full p-4 border-t dark:border-white/5 bg-slate-50 dark:bg-black/20">
           <div className="flex gap-2">
             <button onClick={toggleTheme} className="flex-1 flex items-center justify-center h-10 rounded-lg bg-white dark:bg-white/5 border dark:border-white/10 text-slate-500 transition-colors">
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
             </button>
             <button onClick={handleLogout} className="flex-[2] flex items-center justify-center gap-2 text-rose-500 font-bold text-sm h-10 bg-white dark:bg-white/5 border dark:border-white/10 rounded-lg transition-all hover:bg-rose-50 dark:hover:bg-rose-500/10">
               <LogOut size={16} /> Sair
             </button>
           </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <header className="lg:hidden h-16 bg-white dark:bg-slate-900 border-b dark:border-white/5 flex items-center justify-between px-4 shrink-0 z-30 pt-safe">
           <button onClick={() => setIsMobileMenuOpen(true)} className="p-2 text-slate-500"><Menu size={24} /></button>
           <span className="font-bold dark:text-white">Nexos</span>
           {currentOsc && (
             <div className="bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-400 px-3 py-1 rounded-full text-xs font-bold max-w-[120px] truncate">
                {currentOsc.razao_social}
             </div>
           )}
        </header>

        <main id="main-content" className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
          <div className="max-w-7xl mx-auto pb-safe">
            <Breadcrumbs />
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
