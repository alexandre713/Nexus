import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { OscData, ProjectData } from '../types';
import { Plus, Trash2, Check, X, Building, Folder, FileText, Search, Loader2, MapPin, User, Hash, Edit, Building2, ChevronRight, Globe, EyeOff, Wallet, Calendar } from 'lucide-react';
import { formatCurrency, formatCNPJ } from '../utils/formatters';
import { useToast } from '../context/ToastContext';
import { useNavigate } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog';

const Settings: React.FC = () => {
  const { 
    oscs, projects, addOsc, removeOsc, 
    addProject, updateProject, setActiveOscId, setActiveProjectId, 
    activeOscId, currentOsc 
  } = useAppContext();
  
  const { addToast } = useToast();
  const navigate = useNavigate();
  
  const [showOscForm, setShowOscForm] = useState(false);
  const [newOsc, setNewOsc] = useState<Partial<OscData>>({});
  const [isLoadingCnpj, setIsLoadingCnpj] = useState(false);
  
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [isEditingProject, setIsEditingProject] = useState(false);
  const [newProject, setNewProject] = useState<Partial<ProjectData>>({ publicado: true });

  const [confirmDelete, setConfirmDelete] = useState<{ isOpen: boolean; id: string | null }>({ isOpen: false, id: null });

  const handleCnpjSearch = async () => {
    if (!newOsc.cnpj) return;
    const cleanCnpj = newOsc.cnpj.replace(/[^\d]/g, '');
    if (cleanCnpj.length !== 14) {
      addToast('CNPJ deve conter 14 dígitos', 'warning');
      return;
    }

    setIsLoadingCnpj(true);
    try {
      const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cleanCnpj}`);
      if (!response.ok) throw new Error('CNPJ não encontrado');
      const data = await response.json();
      
      setNewOsc(prev => ({
        ...prev,
        cnpj: formatCNPJ(cleanCnpj),
        razao_social: data.razao_social,
        endereco: `${data.logradouro}, ${data.numero} - ${data.bairro}, ${data.municipio}/${data.uf}`
      }));
      addToast('Dados carregados', 'success');
    } catch (error) {
      addToast('Erro ao buscar CNPJ', 'error');
    } finally {
      setIsLoadingCnpj(false);
    }
  };

  const handleCreateOsc = async () => {
    if (!newOsc.razao_social || !newOsc.cnpj) {
        addToast('Preencha CNPJ e Razão Social', 'warning');
        return;
    }
    await addOsc(newOsc as any);
    setShowOscForm(false);
    setNewOsc({});
  };

  const handleSaveProject = async () => {
    if (!activeOscId || !newProject.numero_ajuste) {
        addToast('Preencha o número do ajuste', 'warning');
        return;
    }
    const payload = { ...newProject, osc_id: activeOscId } as any;
    if (isEditingProject && newProject.id) {
        await updateProject(newProject.id, payload);
    } else {
        await addProject(payload);
    }
    setShowProjectForm(false);
    setNewProject({ publicado: true });
    addToast('Projeto salvo com sucesso', 'success');
  };

  if (!currentOsc) {
    return (
      <div className="space-y-8 animate-fade-in pb-20">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
            <Building className="text-sky-500" /> Organizações Parceiras
          </h2>
          <button onClick={() => setShowOscForm(true)} className="btn-primary"><Plus size={20} /> Nova OSC</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {oscs.map(osc => (
            <div key={osc.id} onClick={() => setActiveOscId(osc.id)} className="group card p-6 cursor-pointer hover:border-sky-500/30 hover:shadow-xl transition-all flex flex-col justify-between h-full dark:bg-slate-900">
              <div>
                <div className="flex justify-between items-start mb-6">
                    <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 font-bold text-lg">{osc.razao_social.charAt(0)}</div>
                    <button onClick={(e) => { e.stopPropagation(); setConfirmDelete({ isOpen: true, id: osc.id }); }} className="p-2 text-slate-300 hover:text-red-500 transition-colors"><Trash2 size={18} /></button>
                </div>
                <h3 className="font-bold text-slate-800 dark:text-white mb-2 line-clamp-2">{osc.razao_social}</h3>
                <p className="text-xs font-mono text-slate-500 mb-5">{osc.cnpj}</p>
              </div>
              <div className="pt-4 border-t border-slate-50 dark:border-white/5 flex items-center justify-between">
                 <span className="text-[10px] font-bold uppercase text-slate-400 group-hover:text-sky-500">Acessar Painel</span>
                 <ChevronRight size={14} className="text-slate-300 group-hover:text-sky-500" />
              </div>
            </div>
          ))}
        </div>

        {showOscForm && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowOscForm(false)} />
            <div className="relative bg-white dark:bg-slate-900 w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden animate-slide-up max-h-[90vh] flex flex-col">
              <div className="px-6 py-5 border-b border-slate-100 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-white/5">
                <h3 className="text-lg font-bold dark:text-white">Nova OSC</h3>
                <button onClick={() => setShowOscForm(false)} className="p-2 text-slate-400"><X size={20} /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
                <div>
                  <label className="form-label">CNPJ</label>
                  <div className="relative">
                    <input className="input-field pr-12 font-mono" value={newOsc.cnpj || ''} onChange={e => setNewOsc({...newOsc, cnpj: e.target.value})} placeholder="00.000.000/0000-00" />
                    <button onClick={handleCnpjSearch} disabled={isLoadingCnpj} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-sky-500">
                      {isLoadingCnpj ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="form-label">Razão Social</label>
                  <input className="input-field" value={newOsc.razao_social || ''} onChange={e => setNewOsc({...newOsc, razao_social: e.target.value})} />
                </div>
                <div>
                  <label className="form-label">Responsável Legal</label>
                  <input className="input-field" value={newOsc.responsavel || ''} onChange={e => setNewOsc({...newOsc, responsavel: e.target.value})} placeholder="Nome do Presidente/Diretor" />
                </div>
                <div>
                  <label className="form-label">CPF do Responsável</label>
                  <input className="input-field font-mono" value={newOsc.responsavel_cpf || ''} onChange={e => setNewOsc({...newOsc, responsavel_cpf: e.target.value})} placeholder="000.000.000-00" />
                </div>
                <div>
                  <label className="form-label">Endereço</label>
                  <textarea className="input-field min-h-[80px]" value={newOsc.endereco || ''} onChange={e => setNewOsc({...newOsc, endereco: e.target.value})} />
                </div>
              </div>
              <div className="p-5 border-t border-slate-100 dark:border-white/10 safe-area-bottom">
                <button onClick={handleCreateOsc} className="btn-primary w-full"><Check size={20} /> Cadastrar OSC</button>
              </div>
            </div>
          </div>
        )}
        <ConfirmDialog isOpen={confirmDelete.isOpen} title="Excluir OSC?" message="Isso apagará permanentemente todos os projetos e lançamentos vinculados." variant="danger" onConfirm={() => confirmDelete.id && removeOsc(confirmDelete.id)} onCancel={() => setConfirmDelete({ isOpen: false, id: null })} />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-24">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3"><Folder className="text-sky-500" /> Termos de Parceria</h2>
          <p className="text-slate-500 text-sm mt-1">Organização: {currentOsc.razao_social}</p>
        </div>
        <button onClick={() => { setNewProject({ publicado: true, tipo_concessao: 'Termo de Fomento' }); setShowProjectForm(true); setIsEditingProject(false); }} className="btn-primary"><Plus size={20} /> Novo Termo</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.filter(p => p.osc_id === activeOscId).map(p => (
           <div key={p.id} onClick={() => { setActiveProjectId(p.id); navigate('/'); }} className="card p-6 cursor-pointer hover:shadow-lg transition-all dark:bg-slate-900 group">
             <div className="flex justify-between items-start mb-4">
               <span className="text-[10px] font-bold uppercase bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-400 px-2 py-0.5 rounded-full">{p.tipo_concessao}</span>
               <button onClick={(e) => { e.stopPropagation(); setNewProject(p); setIsEditingProject(true); setShowProjectForm(true); }} className="text-slate-300 hover:text-sky-500 transition-colors"><Edit size={18} /></button>
             </div>
             <h4 className="font-bold text-slate-800 dark:text-white text-lg mb-1">Ajuste {p.numero_ajuste}</h4>
             <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 line-clamp-1">{p.orgao_concessor}</p>
             <div className="pt-4 border-t border-slate-50 dark:border-white/5 flex justify-between items-center text-[10px] font-bold">
               <div className="flex items-center gap-1 text-emerald-600"><Wallet size={12} /> Saldo: {formatCurrency(p.saldo_ano_anterior)}</div>
               {p.publicado ? <span className="text-emerald-500 flex items-center gap-1"><Globe size={12}/> Público</span> : <span className="text-slate-400 flex items-center gap-1"><EyeOff size={12}/> Oculto</span>}
             </div>
           </div>
        ))}
      </div>

      {showProjectForm && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowProjectForm(false)} />
          <div className="relative bg-white dark:bg-slate-900 w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden animate-slide-up max-h-[90vh] flex flex-col">
            <div className="px-6 py-5 border-b border-slate-100 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-white/5">
              <h3 className="text-lg font-bold dark:text-white">{isEditingProject ? 'Editar Termo' : 'Novo Termo'}</h3>
              <button onClick={() => setShowProjectForm(false)} className="p-2 text-slate-400"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Número do Ajuste *</label>
                  <input className="input-field font-mono" value={newProject.numero_ajuste || ''} onChange={e => setNewProject({...newProject, numero_ajuste: e.target.value})} placeholder="000/2024" />
                </div>
                <div>
                  <label className="form-label">Tipo de Instrumento</label>
                  <select className="input-field" value={newProject.tipo_concessao || 'Termo de Fomento'} onChange={e => setNewProject({...newProject, tipo_concessao: e.target.value})}>
                    <option value="Termo de Fomento">Termo de Fomento</option>
                    <option value="Termo de Colaboração">Termo de Colaboração</option>
                    <option value="Acordo de Cooperação">Acordo de Cooperação</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="form-label">Órgão Concessor</label>
                <input className="input-field" value={newProject.orgao_concessor || ''} onChange={e => setNewProject({...newProject, orgao_concessor: e.target.value})} placeholder="Ex: Secretaria de Saúde" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Vigência Início</label>
                  <input type="date" className="input-field" value={newProject.vigencia_inicio || ''} onChange={e => setNewProject({...newProject, vigencia_inicio: e.target.value})} />
                </div>
                <div>
                  <label className="form-label">Vigência Fim</label>
                  <input type="date" className="input-field" value={newProject.vigencia_fim || ''} onChange={e => setNewProject({...newProject, vigencia_fim: e.target.value})} />
                </div>
              </div>
              <div>
                <label className="form-label">Objeto da Parceria</label>
                <textarea className="input-field min-h-[100px]" value={newProject.objeto_parceria || ''} onChange={e => setNewProject({...newProject, objeto_parceria: e.target.value})} placeholder="Descreva a finalidade..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Saldo Anterior (R$)</label>
                  <input type="number" className="input-field" value={newProject.saldo_ano_anterior || ''} onChange={e => setNewProject({...newProject, saldo_ano_anterior: Number(e.target.value)})} />
                </div>
                <div>
                  <label className="form-label">Transparência</label>
                  <div className="flex items-center gap-3 h-[46px] px-4 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10">
                    <input type="checkbox" className="w-5 h-5 rounded border-slate-300 text-sky-600 focus:ring-sky-500" checked={newProject.publicado} onChange={e => setNewProject({...newProject, publicado: e.target.checked})} />
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Publicar no Portal</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="p-5 border-t border-slate-100 dark:border-white/10 safe-area-bottom">
              <button onClick={handleSaveProject} className="btn-primary w-full"><Check size={20} /> Salvar Termo de Parceria</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;