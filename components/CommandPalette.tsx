import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight, LayoutDashboard, FileText, Database, Settings, LogOut, Building2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

export const CommandPalette: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { oscs, setActiveOscId } = useAppContext();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
        setQuery('');
        setSelectedIndex(0);
      }
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const actions = useMemo(() => {
    const baseActions = [
      { id: 'home', label: 'Ir para Dashboard', icon: LayoutDashboard, action: () => navigate('/') },
      { id: 'audit', label: 'Auditoria IA', icon: FileText, action: () => navigate('/auditoria-ia') },
      { id: 'backup', label: 'Backup e Segurança', icon: Database, action: () => navigate('/backup') },
      { id: 'logout', label: 'Sair do Sistema', icon: LogOut, action: () => logout() },
    ];

    const oscActions = oscs.map(osc => ({
      id: `osc-${osc.id}`,
      label: `Alternar para: ${osc.razao_social}`,
      icon: Building2,
      action: () => { setActiveOscId(osc.id); navigate('/'); }
    }));

    return [...baseActions, ...oscActions].filter(item => 
      (item.label || '').toLowerCase().includes(query.toLowerCase())
    );
  }, [query, oscs, navigate, logout, setActiveOscId]);

  useEffect(() => {
    const handleListNav = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % actions.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + actions.length) % actions.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (actions[selectedIndex]) {
          actions[selectedIndex].action();
          setIsOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleListNav);
    return () => window.removeEventListener('keydown', handleListNav);
  }, [isOpen, actions, selectedIndex]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4">
      <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsOpen(false)} />
      <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl overflow-hidden ring-1 ring-slate-900/5">
        <div className="flex items-center border-b px-4 py-3">
          <Search className="w-5 h-5 text-slate-400 mr-3" />
          <input
            autoFocus
            className="flex-1 bg-transparent outline-none text-slate-700 text-sm h-6"
            placeholder="O que você precisa fazer? (Ctrl+K)"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
          />
        </div>
        <div className="max-h-[300px] overflow-y-auto py-2">
          {actions.map((item, index) => (
            <button
              key={item.id}
              onClick={() => { item.action(); setIsOpen(false); }}
              onMouseEnter={() => setSelectedIndex(index)}
              className={`w-full text-left px-4 py-3 flex items-center justify-between ${index === selectedIndex ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <div className="flex items-center gap-3">
                <item.icon size={18} className={index === selectedIndex ? 'text-sky-600' : 'text-slate-400'} />
                <span className="text-sm font-medium">{item.label}</span>
              </div>
            </button>
          ))}
          {actions.length === 0 && (
            <div className="px-4 py-8 text-center text-slate-400 text-sm">
               Nenhum comando encontrado para "{query}"
            </div>
          )}
        </div>
      </div>
    </div>
  );
};