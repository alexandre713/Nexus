
import React, { useState, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { OscData, ProjectData } from '../types';
import { 
  Plus, Trash2, X, Building, Search, 
  Loader2, Edit, ChevronRight, 
  Phone, Mail, FileText, ArrowLeft,
  Briefcase, Save, ExternalLink
} from 'lucide-react';
import { formatCNPJ, validateCNPJ } from '../utils/formatters';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';

const Settings: React.FC = () => {
  const { 
    oscs, projects, addOsc, updateOsc, removeOsc, 
    addProject, updateProject, removeProject, setActiveOscId, activeOscId, currentOsc 
  } = useAppContext();
  
  const { addToast } = useToast();
  
  // Estados de Controle de UI
  const [showOscForm, setShowOscForm] = useState(false);
  const [isEditingOsc, setIsEditingOsc] = useState(false);
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [isEditingProject, setIsEditingProject] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [oscSearchTerm, setOscSearchTerm] = useState('');
  const [newOsc, setNewOsc] = useState<Partial<OscData>>({});
  const [newProject, setNewProject] = useState<Partial<ProjectData>>({ publicado: true });
  const [isLoadingCnpj, setIsLoadingCnpj] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState<{ isOpen: boolean; id: string | null; type: 'osc' | 'project' }>({ 
    isOpen: false, id: null, type: 'osc' 
  });

  const filteredOscs = useMemo(() => {
    return oscs.filter(osc => 
      osc.razao_social.toLowerCase().includes(oscSearchTerm.toLowerCase()) ||
      osc.cnpj.includes(oscSearchTerm)
    );
  }, [oscs, oscSearchTerm]);

  const openOscModal = (osc?: OscData) => {
    if (osc) {
      setNewOsc({ ...osc });
      setIsEditingOsc(true);
    } else {
      setNewOsc({
        razao_social: '',
        cnpj: '',
        responsavel: '',
        responsavel_cpf: '',
        endereco: '',
        email: '',
        telefone: ''
      });
      setIsEditingOsc(false);
    }
    setShowOscForm(true);
  };

  const openProjectModal = (project?: ProjectData) => {
    if (project) {
      setNewProject({ ...project });
      setIsEditingProject(true);
    } else {
      setNewProject({ 
        publicado: true, 
        osc_id: activeOscId || '',
        numero_ajuste: '',
        tipo_concessao: 'Termo de Fomento',
        objeto_parceria: '',
        saldo_ano_anterior: 0,
        saldo_glosas_ano_anterior: 0
      });
      setIsEditingProject(false);
    }
    setShowProjectForm(true);
  };

  const handleCnpjSearch = async () => {
    if (!newOsc.cnpj) return;
    const cleanCnpj = newOsc.cnpj.replace(/[^\d]/g, '');
    if (!validateCNPJ(cleanCnpj)) {
      addToast('O CNPJ informado possui formato inválido.', 'warning');
      return;
    }

    setIsLoadingCnpj(true);
    try {
      const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cleanCnpj}`);
      if (response.status === 404) throw new Error('NOT_FOUND');
      if (!response.ok) throw new Error('SERVER_ERROR');
      const data = await response.json();
      
      setNewOsc(prev => ({
        ...prev,
        cnpj: formatCNPJ(cleanCnpj),
        razao_social: data.razao_social,
        endereco: `${data.logradouro}, ${data.numero}${data.complemento ? ' ' + data.complemento : ''} - ${data.bairro}, ${data.municipio}/${data.uf}`,
        email: data.email || prev.email,
        telefone: data.ddd_telefone_1 || prev.telefone
      }));
      addToast('Dados integrados com a Receita Federal!', 'success');
    } catch (error: any) {
      if (error.message === 'NOT_FOUND') addToast('CNPJ não localizado.', 'warning');
      else addToast('Falha na consulta externa.', 'error');
    } finally {
      setIsLoadingCnpj(false);
    }
  };

  const handleSaveOsc = async () => {
    if (!newOsc.razao_social || !newOsc.cnpj) {
      addToast('Razão Social e CNPJ são obrigatórios.', 'warning');
      return;
    }
    setIsSaving(true);
    try {
      if (isEditingOsc && newOsc.id) {
        await updateOsc(newOsc.id, newOsc as any);
        addToast('Dados da entidade atualizados.', 'success');
      } else {
        const result = await addOsc(newOsc as any);
        if (result) setActiveOscId(result.id);
        addToast('Organização cadastrada.', 'success');
      }
      setShowOscForm(false);
    } catch (e) {
      addToast('Erro ao salvar OSC.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveProject = async () => {
    if (!activeOscId || !newProject.numero_ajuste) {
      addToast('Número do ajuste é obrigatório.', 'warning');
      return;
    }
    setIsSaving(true);
    try {
      const payload = { ...newProject, osc_id: activeOscId } as any;
      if (isEditingProject && newProject.id) {
        await updateProject(newProject.id, payload);
        addToast('Termo atualizado.', 'success');
      } else {
        await addProject(payload);
        addToast('Novo termo vinculado.', 'success');
      }
      setShowProjectForm(false);
    } catch (e) {
      addToast('Erro ao salvar termo.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete.id) return;
    try {
      if (confirmDelete.type === 'osc') {
        await removeOsc(confirmDelete.id);
        setActiveOscId(null);
        addToast('Entidade removida.', 'success');
      } else {
        await removeProject(confirmDelete.id);
        addToast('Ajuste removido.', 'success');
      }
    } catch (e) {
      addToast('Erro ao excluir registro.', 'error');
    }
    setConfirmDelete({ isOpen: false, id: null, type: 'osc' });
  };

  return (
    <div className="space-y-8 animate-fade-in pb-24">
      
      {!activeOscId ? (
        <>
          {/* LISTA DE OSCs */}
          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border-2 border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6">
             <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-sky-500 text-white rounded-2xl flex items-center justify-center shadow-lg">
                  <Building size={32} />
                </div>
                <div>
                   <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Gestão de OSCs</h2>
                   <p className="text-sm text-slate-500 font-bold uppercase tracking-widest">Controle de Entidades</p>
                </div>
             </div>
             <button onClick={() => openOscModal()} className="btn-primary w-full md:w-auto px-8">
                <Plus size={20} /> Nova OSC
             </button>
          </div>

          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input className="input-field pl-12 h-14" placeholder="Pesquisar OSC por nome ou CNPJ..." value={oscSearchTerm} onChange={(e) => setOscSearchTerm(e.target.value)} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredOscs.map(osc => (
              <div key={osc.id} className="card group hover:border-sky-500 transition-all cursor-pointer p-6 flex flex-col justify-between" onClick={() => setActiveOscId(osc.id)}>
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center font-black text-slate-400 group-hover:bg-sky-500 group-hover:text-white transition-colors">{osc.razao_social.charAt(0)}</div>
                    <div className="flex gap-1">
                       <button 
                        onClick={(e) => { e.stopPropagation(); openOscModal(osc); }} 
                        className="p-2 text-slate-400 hover:text-sky-500 hover:bg-sky-50 dark:hover:bg-sky-500/10 rounded-lg transition-all"
                       >
                          <Edit size={18} />
                       </button>
                       <ChevronRight size={20} className="text-slate-300 group-hover:text-sky-500 group-hover:translate-x-1 transition-all mt-1.5" />
                    </div>
                  </div>
                  <h3 className="font-black text-slate-800 dark:text-white line-clamp-1 text-lg mb-1">{osc.razao_social}</h3>
                  <p className="text-xs font-mono text-slate-500 mb-4">{osc.cnpj}</p>
                </div>
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[10px] font-black uppercase text-slate-400">
                   <span className="flex items-center gap-1"><ExternalLink size={12} /> Gerenciar Parcerias</span>
                   <span className="bg-sky-50 dark:bg-sky-900/20 text-sky-600 px-2 py-0.5 rounded">
                     {projects.filter(p => p.osc_id === osc.id).length} TERMOS
                   </span>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          {/* DETALHES DA OSC SELECIONADA */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-slate-900 text-white p-8 rounded-3xl shadow-2xl relative overflow-hidden">
            <div className="relative z-10">
               <button onClick={() => setActiveOscId(null)} className="flex items-center gap-2 text-sky-400 font-black text-[10px] uppercase tracking-widest hover:text-sky-300 mb-4 transition-colors">
                  <ArrowLeft size={16} /> Voltar para Lista
               </button>
               <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/10 rounded-2xl"><Building size={32} className="text-sky-400" /></div>
                  <div>
                    <h2 className="text-2xl font-black">{currentOsc?.razao_social}</h2>
                    <p className="text-slate-400 font-mono text-xs mt-1">{currentOsc?.cnpj}</p>
                  </div>
               </div>
            </div>
            <div className="flex gap-2 relative z-10 w-full md:w-auto">
               <button onClick={() => openOscModal(currentOsc || undefined)} className="flex-1 md:flex-none px-6 py-3 bg-white text-slate-900 rounded-xl text-xs font-black uppercase shadow-lg hover:bg-slate-100 transition-all flex items-center justify-center gap-2">
                 <Edit size={16} /> Editar OSC
               </button>
               <button onClick={() => setConfirmDelete({ isOpen: true, id: activeOscId, type: 'osc' })} className="px-6 py-3 bg-rose-500/20 text-rose-100 rounded-xl text-xs font-black uppercase hover:bg-rose-500/30 transition-all">
                 <Trash2 size={16} />
               </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
             <div className="lg:col-span-4 space-y-6">
                <div className="card p-6 bg-white dark:bg-slate-900 border-2">
                   <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 border-b pb-2">Informações de Contato</h3>
                   <div className="space-y-4">
                      <div className="space-y-1">
                         <p className="text-[10px] font-black text-slate-400 uppercase">Responsável Legal</p>
                         <p className="text-sm font-bold dark:text-white">{currentOsc?.responsavel || 'N/D'}</p>
                      </div>
                      <div className="pt-4 border-t dark:border-slate-800 space-y-3 text-xs">
                         <p className="flex items-center gap-2 dark:text-white"><Mail size={14} className="text-slate-400"/> {currentOsc?.email || '-'}</p>
                         <p className="flex items-center gap-2 dark:text-white"><Phone size={14} className="text-slate-400"/> {currentOsc?.telefone || '-'}</p>
                      </div>
                   </div>
                </div>
             </div>

             <div className="lg:col-span-8 space-y-6">
                <div className="flex justify-between items-center">
                   <h3 className="text-lg font-black dark:text-white uppercase">Termos de Parceria Ativos</h3>
                   <button onClick={() => openProjectModal()} className="btn-primary py-2 px-4 text-xs">
                      <Plus size={16} /> Novo Ajuste
                   </button>
                </div>

                <div className="space-y-4">
                   {projects.filter(p => p.osc_id === activeOscId).map(project => (
                     <div key={project.id} className="card p-6 bg-white dark:bg-slate-900 border-2 hover:border-sky-500 transition-all flex justify-between items-center group">
                        <div className="space-y-2">
                           <div className="flex items-center gap-2">
                              <FileText size={18} className="text-sky-500" />
                              <h4 className="font-black dark:text-white group-hover:text-sky-600 transition-colors">Ajuste {project.numero_ajuste}</h4>
                           </div>
                           <span className="text-[9px] font-black uppercase text-sky-600 bg-sky-50 dark:bg-sky-900/20 px-2 py-0.5 rounded">{project.tipo_concessao}</span>
                        </div>
                        <div className="flex gap-2">
                           <button onClick={() => openProjectModal(project)} className="p-2 text-slate-400 hover:text-sky-500 hover:bg-sky-50 rounded-lg transition-all"><Edit size={18}/></button>
                           <button onClick={() => setConfirmDelete({ isOpen: true, id: project.id, type: 'project' })} className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"><Trash2 size={18}/></button>
                        </div>
                     </div>
                   ))}
                   {projects.filter(p => p.osc_id === activeOscId).length === 0 && (
                     <div className="p-12 text-center border-2 border-dashed rounded-3xl text-slate-400 font-bold uppercase text-xs">
                        Nenhum termo vinculado a esta organização.
                     </div>
                   )}
                </div>
             </div>
          </div>
        </>
      )}

      {/* --- FORMULÁRIO OSC (MODAL GLOBAL) --- */}
      {showOscForm && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-scale-in border dark:border-white/10 flex flex-col max-h-[90vh]">
            <div className="p-6 border-b flex justify-between items-center bg-slate-50 dark:bg-white/5">
              <h3 className="font-black dark:text-white uppercase text-sm flex items-center gap-2">
                <Building size={18} className="text-sky-500" /> 
                {isEditingOsc ? 'Editar Organização' : 'Nova Organização'}
              </h3>
              <button onClick={() => !isSaving && setShowOscForm(false)} className="text-slate-400 hover:text-slate-600 p-2"><X size={24}/></button>
            </div>
            <div className="p-8 space-y-6 overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="form-label">CNPJ</label>
                  <div className="relative">
                    <input 
                      className="input-field pr-12" 
                      value={newOsc.cnpj || ''} 
                      onChange={e => setNewOsc({...newOsc, cnpj: e.target.value})} 
                      placeholder="00.000.000/0000-00" 
                      disabled={isSaving}
                    />
                    <button 
                      onClick={handleCnpjSearch} 
                      disabled={isLoadingCnpj || isSaving} 
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-sky-500 hover:bg-sky-50 p-1.5 rounded-lg transition-all"
                    >
                      {isLoadingCnpj ? <Loader2 size={18} className="animate-spin"/> : <Search size={18}/>}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="form-label">Razão Social</label>
                  <input 
                    className="input-field" 
                    value={newOsc.razao_social || ''} 
                    onChange={e => setNewOsc({...newOsc, razao_social: e.target.value})} 
                    disabled={isSaving}
                  />
                </div>
                <div className="space-y-2">
                  <label className="form-label">Responsável Legal</label>
                  <input 
                    className="input-field" 
                    value={newOsc.responsavel || ''} 
                    onChange={e => setNewOsc({...newOsc, responsavel: e.target.value})} 
                    disabled={isSaving}
                  />
                </div>
                <div className="space-y-2">
                  <label className="form-label">CPF do Responsável</label>
                  <input 
                    className="input-field" 
                    value={newOsc.responsavel_cpf || ''} 
                    onChange={e => setNewOsc({...newOsc, responsavel_cpf: e.target.value})} 
                    placeholder="000.000.000-00" 
                    disabled={isSaving}
                  />
                </div>
                <div className="col-span-2 space-y-2">
                  <label className="form-label">Endereço Completo</label>
                  <textarea 
                    className="input-field min-h-[80px]" 
                    value={newOsc.endereco || ''} 
                    onChange={e => setNewOsc({...newOsc, endereco: e.target.value})} 
                    disabled={isSaving}
                  />
                </div>
                <div className="space-y-2">
                  <label className="form-label">E-mail</label>
                  <input 
                    className="input-field" 
                    value={newOsc.email || ''} 
                    onChange={e => setNewOsc({...newOsc, email: e.target.value})} 
                    disabled={isSaving}
                  />
                </div>
                <div className="space-y-2">
                  <label className="form-label">Telefone</label>
                  <input 
                    className="input-field" 
                    value={newOsc.telefone || ''} 
                    onChange={e => setNewOsc({...newOsc, telefone: e.target.value})} 
                    disabled={isSaving}
                  />
                </div>
              </div>
            </div>
            <div className="p-6 border-t bg-slate-50 dark:bg-white/5 flex gap-3">
              <button onClick={() => setShowOscForm(false)} disabled={isSaving} className="btn-secondary flex-1">Cancelar</button>
              <button onClick={handleSaveOsc} disabled={isSaving} className="btn-primary flex-[2]">
                {isSaving ? <Loader2 className="animate-spin" size={18} /> : <><Save size={18}/> {isEditingOsc ? 'Atualizar Dados' : 'Salvar Organização'}</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- FORMULÁRIO PROJETO (MODAL GLOBAL) --- */}
      {showProjectForm && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-scale-in border dark:border-white/10 flex flex-col max-h-[90vh]">
             <div className="p-6 border-b flex justify-between items-center bg-slate-50 dark:bg-white/5">
                <h3 className="font-black dark:text-white uppercase text-sm flex items-center gap-2"><Briefcase size={18} className="text-sky-500" /> {isEditingProject ? 'Editar Termo de Parceria' : 'Novo Termo de Parceria'}</h3>
                <button onClick={() => !isSaving && setShowProjectForm(false)} className="text-slate-400 hover:text-slate-600 p-2"><X size={24}/></button>
             </div>
             <div className="p-8 space-y-6 overflow-y-auto custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <div className="space-y-2">
                      <label className="form-label">Número do Ajuste</label>
                      <input className="input-field" value={newProject.numero_ajuste || ''} onChange={e => setNewProject({...newProject, numero_ajuste: e.target.value})} placeholder="Ex: 001/2024" disabled={isSaving} />
                   </div>
                   <div className="space-y-2">
                      <label className="form-label">Modalidade</label>
                      <select className="input-field" value={newProject.tipo_concessao || ''} onChange={e => setNewProject({...newProject, tipo_concessao: e.target.value})} disabled={isSaving}>
                         <option value="Termo de Fomento">Termo de Fomento</option>
                         <option value="Termo de Colaboração">Termo de Colaboração</option>
                         <option value="Acordo de Cooperação">Acordo de Cooperação</option>
                      </select>
                   </div>
                </div>
                <div className="space-y-2">
                  <label className="form-label">Objeto da Parceria</label>
                  <textarea className="input-field min-h-[120px]" value={newProject.objeto_parceria || ''} onChange={e => setNewProject({...newProject, objeto_parceria: e.target.value})} disabled={isSaving} />
                </div>
                <div className="grid grid-cols-2 gap-6">
                   <div className="space-y-2">
                      <label className="form-label">Início da Vigência</label>
                      <input type="date" className="input-field" value={newProject.vigencia_inicio || ''} onChange={e => setNewProject({...newProject, vigencia_inicio: e.target.value})} disabled={isSaving} />
                   </div>
                   <div className="space-y-2">
                      <label className="form-label">Término da Vigência</label>
                      <input type="date" className="input-field" value={newProject.vigencia_fim || ''} onChange={e => setNewProject({...newProject, vigencia_fim: e.target.value})} disabled={isSaving} />
                   </div>
                </div>
                <div className="flex items-center gap-3 p-4 bg-sky-50 dark:bg-sky-500/5 rounded-2xl border border-sky-100 dark:border-sky-500/20">
                   <input 
                    type="checkbox" 
                    id="isPublished" 
                    checked={newProject.publicado} 
                    onChange={e => setNewProject({...newProject, publicado: e.target.checked})}
                    className="w-5 h-5 text-sky-600 rounded"
                    disabled={isSaving}
                   />
                   <label htmlFor="isPublished" className="text-xs font-bold text-sky-800 dark:text-sky-300 uppercase">Publicar no Portal da Transparência</label>
                </div>
             </div>
             <div className="p-6 border-t bg-slate-50 dark:bg-white/5 flex gap-3">
                <button onClick={() => setShowProjectForm(false)} disabled={isSaving} className="btn-secondary flex-1">Cancelar</button>
                <button onClick={handleSaveProject} disabled={isSaving} className="btn-primary flex-[2]">
                   {isSaving ? <Loader2 className="animate-spin" size={18} /> : <><Save size={18}/> Salvar Termo</>}
                </button>
             </div>
          </div>
        </div>
      )}

      {/* DIÁLOGO DE CONFIRMAÇÃO DE EXCLUSÃO */}
      <ConfirmDialog 
        isOpen={confirmDelete.isOpen} 
        title={confirmDelete.type === 'osc' ? "Excluir Organização?" : "Excluir Termo?"}
        message={confirmDelete.type === 'osc' 
          ? "Esta ação apagará permanentemente a entidade e TODOS os termos e dados financeiros vinculados a ela." 
          : "Esta ação apagará todos os dados financeiros vinculados a este termo."} 
        variant="danger" 
        onConfirm={handleDelete} 
        onCancel={() => setConfirmDelete({ isOpen: false, id: null, type: 'osc' })} 
      />

    </div>
  );
};

export default Settings;
