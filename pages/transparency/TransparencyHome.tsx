import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { Search, Building2, Calendar, ArrowRight, FileText, CheckCircle2, AlertCircle, Settings } from 'lucide-react';

const TransparencyHome: React.FC = () => {
  const { projects, oscs } = useAppContext();
  const { isAuthenticated } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');

  const publishedProjects = useMemo(() => {
    return projects
      .filter(p => p.publicado)
      .map(p => {
        const osc = oscs.find(o => o.id === p.osc_id);
        return { ...p, oscName: osc?.razao_social || 'OSC Desconhecida' };
      });
  }, [projects, oscs]);

  const filteredList = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return publishedProjects.filter(p => 
      (p.numero_ajuste || '').toLowerCase().includes(term) ||
      (p.oscName || '').toLowerCase().includes(term) ||
      (p.objeto_parceria || '').toLowerCase().includes(term)
    );
  }, [publishedProjects, searchTerm]);

  return (
    <div className="space-y-10 animate-fade-in">
      <div className="text-center max-w-3xl mx-auto space-y-6">
        <h2 className="text-3xl md:text-5xl font-bold text-slate-900 tracking-tight">Transparência Ativa</h2>
        <div className="relative max-w-xl mx-auto">
           <input 
             className="w-full pl-12 pr-6 py-4 rounded-2xl ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
             placeholder="Busque por OSC ou número do ajuste..."
             value={searchTerm}
             onChange={(e) => setSearchTerm(e.target.value)}
           />
           <Search className="absolute left-4 top-4 text-slate-400" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         {filteredList.map(project => (
           <Link to={`/transparencia/termo/${project.id}`} key={project.id} className="bg-white p-6 rounded-2xl border border-slate-200 hover:shadow-lg transition-all flex flex-col justify-between">
             <div>
               <span className="text-[10px] font-bold uppercase tracking-widest bg-slate-100 text-slate-500 px-2 py-1 rounded">{project.tipo_concessao}</span>
               <h4 className="font-bold text-lg mt-3">Ajuste {project.numero_ajuste}</h4>
               <p className="text-sm text-slate-500 flex items-center gap-2 mb-4"><Building2 size={14}/> {project.oscName}</p>
               <p className="text-sm text-slate-600 line-clamp-2 italic">"{project.objeto_parceria}"</p>
             </div>
             <div className="mt-6 pt-4 border-t flex justify-between items-center text-xs font-bold text-sky-600">
               <span>Ver Detalhes</span>
               <ArrowRight size={16} />
             </div>
           </Link>
         ))}
      </div>
    </div>
  );
};

export default TransparencyHome;