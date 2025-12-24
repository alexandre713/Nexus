import React from 'react';
import { ChevronRight, Home, Building2, FolderOpen } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

const Breadcrumbs: React.FC = () => {
  const { currentOsc, currentProject, setActiveOscId, setActiveProjectId } = useAppContext();

  return (
    <div className="flex items-center gap-2 text-sm text-slate-500 mb-6 animate-fade-in">
      <button 
        onClick={() => { setActiveOscId(null); setActiveProjectId(null); }}
        className={`flex items-center gap-1 hover:text-sky-600 transition-colors ${!currentOsc ? 'font-bold text-slate-800' : ''}`}
      >
        <Home size={14} />
        <span>Município</span>
      </button>

      {currentOsc && (
        <>
          <ChevronRight size={14} className="text-slate-300" />
          <button 
            onClick={() => setActiveProjectId(null)}
            className={`flex items-center gap-1 hover:text-sky-600 transition-colors max-w-[150px] truncate ${!currentProject ? 'font-bold text-slate-800' : ''}`}
            title={currentOsc.razao_social}
          >
            <Building2 size={14} />
            <span className="truncate">{currentOsc.razao_social}</span>
          </button>
        </>
      )}

      {currentProject && (
        <>
          <ChevronRight size={14} className="text-slate-300" />
          <div className="flex items-center gap-1 font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-100">
            <FolderOpen size={14} />
            <span>Ajuste {currentProject.numero_ajuste}</span>
          </div>
        </>
      )}
    </div>
  );
};

export default Breadcrumbs;