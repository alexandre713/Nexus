
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { FonteReceita, CategoriaDespesa, StatusGlosa, TransactionFormData, Receita, Despesa, ImportPreviewItem, ImportTemplate } from '../types';
import { formatCurrency, formatDate, formatMonthYear, roundFinancial, safeSum, parseCurrency } from '../utils/formatters';
import { parseFileData, processImportData } from '../utils/csvHelper';
import { 
  Plus, Trash2, Search, X, ArrowUpCircle, ArrowDownCircle, Wallet, 
  ChevronRight, Save, FileUp, CheckCircle2, Loader2, Info, 
  CheckSquare, Square, AlertOctagon, FileSpreadsheet, Table, Check
} from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';

type Tab = 'receitas' | 'despesas' | 'rendimentos';

const checkDuplicate = (type: 'receita' | 'despesa', payload: any, existingList: any[]) => {
  return existingList.find(existing => {
    if (payload.id && existing.id === payload.id) return false;
    if (type === 'receita') {
      const sameEmpenho = payload.numero_empenho && payload.numero_empenho !== 'S/N' ? existing.numero_empenho === payload.numero_empenho : true;
      return sameEmpenho && existing.data_credito === payload.data_credito && roundFinancial(existing.valor) === roundFinancial(payload.valor);
    } else {
      const sameDoc = payload.numero_documento && payload.numero_documento !== 'S/N' ? existing.numero_documento === payload.numero_documento : true;
      return sameDoc && existing.data_pagamento === payload.data_pagamento && roundFinancial(existing.valor) === roundFinancial(payload.valor) && existing.credor.toLowerCase().trim() === payload.credor.toLowerCase().trim();
    }
  });
};

const DuplicateWarningModal: React.FC<{ isOpen: boolean, onConfirm: () => void, onCancel: () => void, duplicate: Receita | Despesa | null, type: 'receita' | 'despesa' }> = ({ isOpen, onConfirm, onCancel, duplicate, type }) => {
  if (!isOpen || !duplicate) return null;
  const dRec = duplicate as Receita;
  const dDesp = duplicate as Despesa;
  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border-2 border-amber-500 animate-scale-in p-8 text-center">
          <div className="w-16 h-16 bg-amber-100 dark:bg-amber-500/20 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-6"><AlertOctagon size={32} /></div>
          <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2 uppercase">Possível Duplicidade</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Um lançamento idêntico foi identificado no sistema.</p>
          <div className="bg-slate-50 dark:bg-white/5 p-4 rounded-2xl text-left mb-8 space-y-2">
            <p className="text-sm font-bold dark:text-white truncate">{type === 'receita' ? (dRec.descricao || 'Receita') : dDesp.credor}</p>
            <div className="flex justify-between items-center text-xs font-mono font-bold">
              <span className="text-slate-500">{formatDate(dRec.data_credito || dDesp.data_pagamento)}</span>
              <span className="text-amber-600">{formatCurrency(duplicate.valor)}</span>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <button onClick={onConfirm} className="w-full py-3.5 bg-amber-600 text-white font-black rounded-xl uppercase text-xs">Ignorar e Salvar</button>
            <button onClick={onCancel} className="w-full py-3.5 bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 font-black rounded-xl uppercase text-xs">Cancelar</button>
          </div>
      </div>
    </div>
  );
};

const Transactions: React.FC = () => {
  const { 
    oscs, projects, activeOscId, setActiveOscId, activeProjectId, setActiveProjectId, 
    currentProject, projectReceitas, projectDespesas, projectDadosMensais,
    addReceita, updateReceita, removeReceita, removeReceitasBatch,
    addDespesa, updateDespesa, removeDespesa, removeDespesasBatch,
    updateDadosMensais, removeDadosMensais, addReceitasBatch, addDespesasBatch,
    importTemplates
  } = useAppContext();
  
  const { addToast } = useToast();
  
  const [activeTab, setActiveTab] = useState<Tab>('receitas');
  const [searchTerm, setSearchTerm] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<TransactionFormData>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [duplicateFound, setDuplicateFound] = useState<Receita | Despesa | null>(null);
  const [pendingSavePayload, setPendingSavePayload] = useState<any>(null);
  
  // Estados de Importação
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importStep, setImportStep] = useState<1 | 2>(1);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [processedImportData, setProcessedImportData] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set<string>());
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  useEffect(() => {
    setSelectedIds(new Set<string>());
  }, [activeTab, activeProjectId]);

  const filteredList = useMemo(() => {
    if (!currentProject) return [];
    let list: any[] = activeTab === 'receitas' ? projectReceitas : activeTab === 'despesas' ? projectDespesas : projectDadosMensais;
    const term = searchTerm.toLowerCase().trim();
    if (!term) return list;
    return list.filter((item: any) => {
      const desc = (item.descricao || item.credor || item.numero_empenho || '').toLowerCase();
      const valStr = formatCurrency(item.valor || item.rendimentos_financeiros).toLowerCase();
      return desc.includes(term) || valStr.includes(term);
    });
  }, [activeTab, projectReceitas, projectDespesas, projectDadosMensais, currentProject, searchTerm]);

  // Filtra templates baseados na aba atual (receitas ou despesas)
  const filteredTemplates = useMemo(() => {
    return importTemplates.filter(t => t.type === activeTab);
  }, [importTemplates, activeTab]);

  const handleOpenDrawer = (item?: any) => {
    if (item) {
      setFormData({
        ...item,
        valor: item.valor != null ? String(item.valor).replace('.', ',') : '',
        rendimentos_financeiros: item.rendimentos_financeiros != null ? String(item.rendimentos_financeiros).replace('.', ',') : '',
        glosa_valor: item.glosa_valor != null ? String(item.glosa_valor).replace('.', ',') : '0',
        devolucao_valor: item.devolucao_valor != null ? String(item.devolucao_valor).replace('.', ',') : '0'
      });
    } else {
      setFormData({
        data_credito: new Date().toISOString().slice(0, 10),
        data_pagamento: new Date().toISOString().slice(0, 10),
        mes_ano: new Date().toISOString().slice(0, 7),
        valor: '',
        rendimentos_financeiros: '',
        descricao: '',
        credor: '',
        numero_empenho: '',
        numero_documento: '',
        tipo_documento: 'NF',
        fonte: FonteReceita.MUNICIPAL,
        categoria: CategoriaDespesa.OUTRAS,
        status_glosa: StatusGlosa.REGULAR,
        glosa_valor: '0',
        devolucao_valor: '0',
        conciliado: false
      });
    }
    setIsDrawerOpen(true);
  };

  /**
   * Lógica de Importação Massiva
   */
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImportFile(file);
      // Reseta template se for diferente do tipo do arquivo
      setSelectedTemplateId('');
    }
  };

  const processImportPreview = () => {
    if (!importFile || !currentProject) return;

    // Se não selecionou template, tenta o padrão se existir, senão avisa
    const template = importTemplates.find(t => t.id === selectedTemplateId) || 
                     importTemplates.find(t => t.name.includes("Padrão") && t.type === activeTab);

    if (!template && filteredTemplates.length > 0) {
      addToast('Selecione um modelo de mapeamento.', 'warning');
      return;
    }

    setIsSaving(true);
    parseFileData(importFile, (rawData) => {
      const { processed } = processImportData(
        rawData, 
        (template?.mapping as any) || {}, 
        activeTab as 'receitas' | 'despesas', 
        currentProject.osc_id, 
        currentProject.id,
        importFile.name
      );

      setProcessedImportData(processed);
      setImportStep(2);
      setIsSaving(false);
    });
  };

  const confirmImport = async () => {
    const validItems = processedImportData.filter(i => !i._error);
    if (validItems.length === 0) {
       addToast('Nenhum dado válido para importar.', 'error');
       return;
    }

    setIsSaving(true);
    try {
      if (activeTab === 'receitas') {
        await addReceitasBatch(validItems);
      } else {
        await addDespesasBatch(validItems);
      }
      
      addToast(`${validItems.length} registros importados com sucesso!`, 'success');
      setIsImportModalOpen(false);
      resetImportState();
    } catch (e) {
      addToast('Erro ao salvar lote no banco de dados.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const resetImportState = () => {
    setImportStep(1);
    setImportFile(null);
    setProcessedImportData([]);
    setSelectedTemplateId('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const executeSave = async (payload: any) => {
    setIsSaving(true);
    try {
      if (activeTab === 'receitas') {
        formData.id ? await updateReceita(formData.id, payload) : await addReceita(payload);
      } else if (activeTab === 'despesas') {
        formData.id ? await updateDespesa(formData.id, payload) : await addDespesa(payload);
      } else {
        await updateDadosMensais(payload);
      }
      setIsDrawerOpen(false);
      setDuplicateFound(null);
      setPendingSavePayload(null);
      addToast('Lançamento salvo com sucesso.', 'success');
    } catch (e) {
      addToast('Erro ao salvar no banco de dados.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async () => {
    if (!currentProject || isSaving) return;
    try {
      if (activeTab === 'receitas') {
        const v = parseCurrency(formData.valor);
        if (v <= 0 || !formData.data_credito) return addToast('Data e Valor são obrigatórios.', 'warning');
        const p = { 
            osc_id: currentProject.osc_id, 
            project_id: currentProject.id, 
            data_credito: formData.data_credito, 
            valor: v, 
            numero_empenho: formData.numero_empenho || '', 
            descricao: formData.descricao || '', 
            fonte: formData.fonte || FonteReceita.MUNICIPAL, 
            conciliado: !!formData.conciliado 
        };
        const d = checkDuplicate('receita', { ...p, id: formData.id }, projectReceitas);
        if (d) { setDuplicateFound(d); setPendingSavePayload(p); return; }
        await executeSave(p);
      } else if (activeTab === 'despesas') {
        const v = parseCurrency(formData.valor);
        if (v <= 0 || !formData.data_pagamento || !formData.credor) return addToast('Data, Credor e Valor são obrigatórios.', 'warning');
        const p = { 
            osc_id: currentProject.osc_id, 
            project_id: currentProject.id, 
            data_pagamento: formData.data_pagamento, 
            valor: v, 
            credor: formData.credor.trim(), 
            categoria: formData.categoria || CategoriaDespesa.OUTRAS, 
            tipo_documento: formData.tipo_documento || 'NF', 
            numero_documento: formData.numero_documento || '', 
            fonte: formData.fonte || FonteReceita.MUNICIPAL, 
            status_glosa: formData.status_glosa || StatusGlosa.REGULAR, 
            glosa_valor: parseCurrency(formData.glosa_valor), 
            devolucao_valor: parseCurrency(formData.devolucao_valor), 
            conciliado: !!formData.conciliado 
        };
        const d = checkDuplicate('despesa', { ...p, id: formData.id }, projectDespesas);
        if (d) { setDuplicateFound(d); setPendingSavePayload(p); return; }
        await executeSave(p);
      } else {
        const v = parseCurrency(formData.rendimentos_financeiros);
        if (!formData.mes_ano) return addToast('Mês é obrigatório.', 'warning');
        await executeSave({ 
            osc_id: currentProject.osc_id, 
            project_id: currentProject.id, 
            mes_ano: formData.mes_ano, 
            rendimentos_financeiros: v 
        });
      }
    } catch (e) {
      addToast('Erro técnico ao validar campos.', 'error');
    }
  };

  const handleDeleteIndividual = async () => {
    if (!formData.id) return;
    try {
      if (activeTab === 'receitas') await removeReceita(formData.id);
      else if (activeTab === 'despesas') await removeDespesa(formData.id);
      else await removeDadosMensais(formData.id);
      
      setIsDrawerOpen(false);
      setIsDeleteConfirmOpen(false);
      addToast('Registro removido.', 'success');
    } catch (e) {
      addToast('Falha ao remover registro.', 'error');
    }
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds) as string[];
    try {
      if (activeTab === 'receitas') await removeReceitasBatch(ids);
      else if (activeTab === 'despesas') await removeDespesasBatch(ids);
      
      setSelectedIds(new Set<string>());
      setIsBulkDeleteConfirmOpen(false);
      addToast(`${ids.length} itens removidos com sucesso.`, 'success');
    } catch (e) {
      addToast('Erro na exclusão em massa.', 'error');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredList.length) setSelectedIds(new Set<string>());
    else setSelectedIds(new Set<string>(filteredList.map(i => i.id)));
  };

  const toggleSelectOne = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = new Set<string>(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  if (!currentProject) return (
    <div className="flex flex-col items-center justify-center h-[60vh] text-slate-500 p-6 animate-fade-in">
       <div className="w-20 h-20 bg-slate-100 dark:bg-white/5 rounded-full flex items-center justify-center mb-6"><Wallet size={40} className="opacity-30" /></div>
       <p className="text-lg font-bold mb-8 text-center dark:text-white">Selecione o contexto para lançamentos</p>
       <div className="w-full max-w-md space-y-4">
          <select className="input-field" value={activeOscId || ''} onChange={(e) => { setActiveOscId(e.target.value); setActiveProjectId(null); }}>
             <option value="">Selecione a Organização...</option>
             {oscs.map(o => <option key={o.id} value={o.id}>{o.razao_social}</option>)}
          </select>
          <select className="input-field" value={activeProjectId || ''} onChange={(e) => setActiveProjectId(e.target.value)} disabled={!activeOscId}>
             <option value="">Selecione o Projeto/Termo...</option>
             {projects.filter(p => p.osc_id === activeOscId).map(p => <option key={p.id} value={p.id}>Ajuste {p.numero_ajuste}</option>)}
          </select>
       </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
      {/* Tabs */}
      <div className="grid grid-cols-3 gap-3">
        {(['receitas', 'despesas', 'rendimentos'] as Tab[]).map(tab => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab)} 
            className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
              activeTab === tab 
                ? 'bg-sky-50 dark:bg-sky-500/10 border-sky-500 shadow-lg scale-[1.02]' 
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
            }`}
          >
            {tab === 'receitas' && <ArrowUpCircle size={24} className={activeTab === tab ? 'text-emerald-500' : 'text-slate-400'} />}
            {tab === 'despesas' && <ArrowDownCircle size={24} className={activeTab === tab ? 'text-rose-500' : 'text-slate-400'} />}
            {tab === 'rendimentos' && <Wallet size={24} className={activeTab === tab ? 'text-blue-500' : 'text-slate-400'} />}
            <span className={`text-[10px] font-black uppercase tracking-widest ${activeTab === tab ? 'text-sky-600 dark:text-sky-400' : 'text-slate-500'}`}>
              {tab}
            </span>
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row gap-4">
         <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input className="input-field pl-12 h-14" placeholder="Filtrar nesta lista..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
         </div>
         <div className="flex gap-2">
           {selectedIds.size > 0 && (
             <button onClick={() => setIsBulkDeleteConfirmOpen(true)} className="btn-secondary h-14 px-6 border-rose-200 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10">
               <Trash2 size={20} /> Excluir ({selectedIds.size})
             </button>
           )}
           
           {activeTab !== 'rendimentos' && (
             <button 
                onClick={() => setIsImportModalOpen(true)} 
                className="btn-secondary h-14 px-6 border-dashed border-2 hover:border-sky-500 hover:text-sky-600 transition-all"
             >
                <FileUp size={20} /> Importar
             </button>
           )}

           <button onClick={() => handleOpenDrawer()} className="btn-primary h-14 px-8 whitespace-nowrap shadow-xl">
             <Plus size={20} /> Novo Lançamento
           </button>
         </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden border-none ring-1 ring-slate-200 dark:ring-slate-800 shadow-xl">
         <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
               <thead className="bg-slate-50 dark:bg-white/5 text-slate-400 font-black uppercase text-[10px]">
                  <tr>
                    {activeTab !== 'rendimentos' && (
                      <th className="w-12 px-6 py-4">
                        <button onClick={toggleSelectAll} className="text-slate-300 hover:text-sky-500 transition-colors">
                          {selectedIds.size === filteredList.length && filteredList.length > 0 ? <CheckSquare size={20} className="text-sky-500" /> : <Square size={20} />}
                        </button>
                      </th>
                    )}
                    <th className="px-6 py-4">Referência / Data</th>
                    <th className="px-6 py-4">Descrição / Credor</th>
                    <th className="px-6 py-4 text-right">Valor Líquido</th>
                    <th className="w-12"></th>
                  </tr>
               </thead>
               <tbody className="divide-y dark:divide-white/5">
                  {filteredList.map(item => (
                    <tr 
                      key={item.id} 
                      className={`hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer group transition-colors ${selectedIds.has(item.id) ? 'bg-sky-50 dark:bg-sky-500/5' : ''}`}
                      onClick={() => handleOpenDrawer(item)}
                    >
                       {activeTab !== 'rendimentos' && (
                         <td className="px-6 py-4" onClick={(e) => toggleSelectOne(item.id, e)}>
                           <button className="text-slate-300 group-hover:text-sky-500 transition-colors">
                             {selectedIds.has(item.id) ? <CheckSquare size={20} className="text-sky-500" /> : <Square size={20} />}
                           </button>
                         </td>
                       )}
                       <td className="px-6 py-4 font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                         {item.mes_ano ? formatMonthYear(item.mes_ano) : formatDate(item.data_credito || item.data_pagamento)}
                       </td>
                       <td className="px-6 py-4">
                          <div className="flex flex-col">
                             <span className="font-black text-slate-800 dark:text-white uppercase tracking-tight truncate max-w-[280px]">
                               {item.mes_ano ? 'Rendimento de Aplicação' : (item.descricao || item.credor)}
                             </span>
                             {item.conciliado && <span className="text-[9px] text-emerald-500 font-black flex items-center gap-1 uppercase tracking-widest mt-0.5"><CheckCircle2 size={10}/> Conciliado</span>}
                          </div>
                       </td>
                       <td className={`px-6 py-4 text-right font-black ${activeTab === 'receitas' ? 'text-emerald-600' : activeTab === 'despesas' ? 'text-rose-500' : 'text-blue-600'}`}>
                         {formatCurrency(item.valor || item.rendimentos_financeiros)}
                       </td>
                       <td className="px-6 py-4 text-slate-300 group-hover:text-slate-400 transition-colors">
                         <ChevronRight size={18} />
                       </td>
                    </tr>
                  ))}
                  {filteredList.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-20 text-center text-slate-400 italic">
                        Nenhum registro localizado para o termo selecionado.
                      </td>
                    </tr>
                  )}
               </tbody>
            </table>
         </div>
      </div>

      {/* CRUD Drawer */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-[400] flex justify-end">
           <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm animate-fade-in" onClick={() => !isSaving && setIsDrawerOpen(false)} />
           <div className="relative w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col animate-slide-in border-l dark:border-white/10">
              <div className="p-6 border-b flex justify-between items-center bg-slate-50 dark:bg-white/5">
                 <h3 className="font-black text-lg dark:text-white flex items-center gap-3 uppercase tracking-tighter">
                   {activeTab === 'receitas' ? <ArrowUpCircle className="text-emerald-500" /> : activeTab === 'despesas' ? <ArrowDownCircle className="text-rose-500" /> : <Wallet className="text-blue-500" />}
                   {formData.id ? 'Editar Registro' : 'Novo Lançamento'}
                 </h3>
                 <button onClick={() => setIsDrawerOpen(false)} className="p-2 text-slate-400 hover:text-slate-600 transition-colors"><X size={24} /></button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
                 {/* Switch Conciliação */}
                 <div className="flex items-center justify-between p-5 bg-slate-50 dark:bg-white/5 rounded-3xl border dark:border-white/10">
                    <div>
                      <p className="text-xs font-black dark:text-white uppercase tracking-widest">Item Conciliado?</p>
                      <p className="text-[10px] text-slate-500 uppercase font-bold">Validado pelo extrato bancário</p>
                    </div>
                    <button 
                      onClick={() => setFormData({...formData, conciliado: !formData.conciliado})} 
                      className={`w-14 h-7 rounded-full transition-all relative ${formData.conciliado ? 'bg-emerald-500 shadow-lg shadow-emerald-500/20' : 'bg-slate-300 dark:bg-slate-700'}`}
                    >
                      <div className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow-md transition-all ${formData.conciliado ? 'left-8' : 'left-1'}`} />
                    </button>
                 </div>

                 {activeTab === 'rendimentos' ? (
                   <div className="space-y-6">
                      <div className="space-y-2">
                        <label className="form-label">Mês de Referência</label>
                        <input type="month" className="input-field h-14" value={formData.mes_ano || ''} onChange={e => setFormData({...formData, mes_ano: e.target.value})} />
                      </div>
                      <div className="space-y-2">
                        <label className="form-label">Valor do Rendimento (R$)</label>
                        <input className="input-field h-14 text-blue-600 font-black text-lg" value={formData.rendimentos_financeiros || ''} onChange={e => setFormData({...formData, rendimentos_financeiros: e.target.value})} placeholder="0,00" />
                      </div>
                   </div>
                 ) : (
                   <div className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="form-label">Data</label>
                          <input type="date" className="input-field h-14" value={activeTab === 'receitas' ? formData.data_credito : formData.data_pagamento} onChange={e => setFormData({...formData, [activeTab === 'receitas' ? 'data_credito' : 'data_pagamento']: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                          <label className="form-label">Valor (R$)</label>
                          <input className="input-field h-14 font-black text-lg" value={formData.valor || ''} onChange={e => setFormData({...formData, valor: e.target.value})} placeholder="0,00" />
                        </div>
                      </div>

                      {activeTab === 'receitas' ? (
                        <div className="space-y-6">
                          <div className="space-y-2">
                            <label className="form-label">Nº Empenho / Documento</label>
                            <input className="input-field h-14" value={formData.numero_empenho || ''} onChange={e => setFormData({...formData, numero_empenho: e.target.value})} placeholder="Ex: 2024NE001" />
                          </div>
                          <div className="space-y-2">
                            <label className="form-label">Descrição do Recurso</label>
                            <textarea className="input-field min-h-[120px] py-4" value={formData.descricao || ''} onChange={e => setFormData({...formData, descricao: e.target.value})} placeholder="Ex: Repasse referente à 3ª parcela..." />
                          </div>
                          <div className="space-y-2">
                            <label className="form-label">Fonte de Recurso</label>
                            <select className="input-field h-14" value={formData.fonte} onChange={e => setFormData({...formData, fonte: e.target.value as FonteReceita})}>
                               {Object.values(FonteReceita).map(f => <option key={f} value={f}>{f}</option>)}
                            </select>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          <div className="space-y-2">
                            <label className="form-label">Credor / Fornecedor</label>
                            <input className="input-field h-14 font-bold" value={formData.credor || ''} onChange={e => setFormData({...formData, credor: e.target.value})} placeholder="Nome da empresa ou pessoa" />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label className="form-label">Categoria</label>
                              <select className="input-field h-14 text-xs" value={formData.categoria} onChange={e => setFormData({...formData, categoria: e.target.value as CategoriaDespesa})}>
                                {Object.values(CategoriaDespesa).map(c => <option key={c} value={c}>{c}</option>)}
                              </select>
                            </div>
                            <div className="space-y-2">
                              <label className="form-label">Nº Documento</label>
                              <input className="input-field h-14" value={formData.numero_documento || ''} onChange={e => setFormData({...formData, numero_documento: e.target.value})} placeholder="NF-e" />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <label className="form-label">Status de Auditoria (Glosa)</label>
                            <select className="input-field h-14 text-xs font-bold" value={formData.status_glosa} onChange={e => setFormData({...formData, status_glosa: e.target.value as StatusGlosa})}>
                              {Object.values(StatusGlosa).map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </div>
                          {formData.status_glosa !== StatusGlosa.REGULAR && (
                            <div className="grid grid-cols-2 gap-4 animate-fade-in p-4 bg-rose-50 dark:bg-rose-500/10 rounded-2xl border border-rose-100 dark:border-rose-500/20">
                               <div className="space-y-1">
                                  <label className="text-[9px] font-black uppercase text-rose-600">Valor Glosado</label>
                                  <input className="w-full bg-transparent outline-none font-black text-rose-700 dark:text-rose-400" value={formData.glosa_valor || ''} onChange={e => setFormData({...formData, glosa_valor: e.target.value})} />
                               </div>
                               <div className="space-y-1">
                                  <label className="text-[9px] font-black uppercase text-rose-600">Valor Devolvido</label>
                                  <input className="w-full bg-transparent outline-none font-black text-rose-700 dark:text-rose-400" value={formData.devolucao_valor || ''} onChange={e => setFormData({...formData, devolucao_valor: e.target.value})} />
                               </div>
                            </div>
                          )}
                        </div>
                      )}
                   </div>
                 )}
              </div>

              <div className="p-8 border-t bg-slate-50 dark:bg-white/5 flex flex-col gap-3">
                 <button onClick={handleSave} disabled={isSaving} className="w-full btn-primary h-14 text-base shadow-xl">
                   {isSaving ? <Loader2 className="animate-spin" /> : <><Save size={22} /> Salvar Alterações</>}
                 </button>
                 {formData.id && (
                   <button onClick={() => setIsDeleteConfirmOpen(true)} className="w-full py-4 text-xs font-black text-rose-500 uppercase tracking-widest hover:text-rose-600 transition-colors flex items-center justify-center gap-2">
                     <Trash2 size={16} /> Excluir Registro Definitivamente
                   </button>
                 )}
              </div>
           </div>
        </div>
      )}

      {/* Modal de Importação em Lote */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-[450] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
           <div className="bg-white dark:bg-slate-900 w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border dark:border-white/10 animate-scale-in">
              <div className="p-6 border-b flex justify-between items-center bg-slate-50 dark:bg-white/5">
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-sky-500 text-white rounded-xl flex items-center justify-center"><FileSpreadsheet size={24} /></div>
                    <div>
                       <h3 className="font-black text-lg dark:text-white uppercase tracking-tight">Importação de {activeTab}</h3>
                       <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Processamento em Lote • Ajuste {currentProject.numero_ajuste}</p>
                    </div>
                 </div>
                 <button onClick={() => { setIsImportModalOpen(false); resetImportState(); }} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 rounded-full transition-colors"><X size={24} /></button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
                 {importStep === 1 ? (
                   <div className="space-y-8 max-w-2xl mx-auto">
                      <div className="space-y-3">
                         <label className="form-label">1. Selecionar Arquivo (CSV ou JSON)</label>
                         <div 
                           className={`border-2 border-dashed rounded-3xl p-10 flex flex-col items-center justify-center text-center transition-all cursor-pointer group ${importFile ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/5' : 'border-slate-200 dark:border-slate-800 hover:border-sky-400'}`}
                           onClick={() => fileInputRef.current?.click()}
                         >
                            <input type="file" ref={fileInputRef} className="hidden" accept=".csv,.json" onChange={handleFileSelect} />
                            {importFile ? (
                               <div className="space-y-2">
                                  <div className="w-16 h-16 bg-sky-500 text-white rounded-2xl flex items-center justify-center mx-auto shadow-lg"><Check size={32} /></div>
                                  <p className="font-black dark:text-white mt-4">{importFile.name}</p>
                                  <p className="text-xs text-sky-600 font-bold uppercase">Arquivo Selecionado</p>
                               </div>
                            ) : (
                               <div className="space-y-4">
                                  <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-2xl flex items-center justify-center mx-auto group-hover:scale-110 transition-transform"><FileUp size={32} /></div>
                                  <div>
                                     <p className="font-black dark:text-white">Clique para selecionar</p>
                                     <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">Formatos suportados: .csv, .json</p>
                                  </div>
                               </div>
                            )}
                         </div>
                      </div>

                      <div className="space-y-3">
                         <label className="form-label">2. Escolher Modelo de Mapeamento</label>
                         <select 
                            className="input-field h-14"
                            value={selectedTemplateId}
                            onChange={e => setSelectedTemplateId(e.target.value)}
                         >
                            <option value="">Selecione um modelo...</option>
                            {filteredTemplates.map(t => (
                               <option key={t.id} value={t.id}>{t.name}</option>
                            ))}
                         </select>
                         <p className="text-[10px] text-slate-500 font-medium px-2">Crie novos modelos em <span className="font-bold">Admin > Modelos de Importação</span> para ler colunas personalizadas.</p>
                      </div>
                   </div>
                 ) : (
                   <div className="space-y-6 animate-fade-in">
                      <div className="flex items-center justify-between p-4 bg-sky-50 dark:bg-sky-500/10 rounded-2xl border border-sky-100 dark:border-sky-500/20">
                         <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-white dark:bg-slate-900 rounded-xl flex items-center justify-center text-sky-500 shadow-sm"><Table size={20} /></div>
                            <div>
                               <p className="text-[10px] font-black text-sky-600 dark:text-sky-400 uppercase tracking-widest">Resumo de Processamento</p>
                               <p className="font-black dark:text-white text-base">{processedImportData.length} registros detectados</p>
                            </div>
                         </div>
                         <div className="text-right">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Valor Total Bruto</p>
                            <p className="font-black text-sky-600 text-lg">{formatCurrency(safeSum(processedImportData.map(i => i.valor)))}</p>
                         </div>
                      </div>

                      <div className="border rounded-2xl overflow-hidden shadow-sm">
                         <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 dark:bg-white/5 text-slate-500 font-bold uppercase">
                               <tr>
                                  <th className="px-4 py-3">Data</th>
                                  <th className="px-4 py-3">Descrição / Credor</th>
                                  <th className="px-4 py-3 text-right">Valor</th>
                                  <th className="px-4 py-3 text-center">Status</th>
                               </tr>
                            </thead>
                            <tbody className="divide-y dark:divide-white/5">
                               {processedImportData.slice(0, 10).map((item, idx) => (
                                  <tr key={idx} className={`hover:bg-slate-50 dark:hover:bg-white/5 ${item._error ? 'bg-rose-50/50' : ''}`}>
                                     <td className="px-4 py-3 font-mono">{item.data_credito || item.data_pagamento || 'DATA INVÁLIDA'}</td>
                                     <td className="px-4 py-3 font-bold uppercase truncate max-w-[200px]">{item.descricao || item.credor}</td>
                                     <td className="px-4 py-3 text-right font-black">{formatCurrency(item.valor)}</td>
                                     <td className="px-4 py-3 text-center">
                                        {item._error ? 
                                          <span className="text-rose-500 flex justify-center"><AlertOctagon size={16} /></span> : 
                                          <span className="text-emerald-500 flex justify-center"><CheckCircle2 size={16} /></span>
                                        }
                                     </td>
                                  </tr>
                               ))}
                            </tbody>
                         </table>
                         {processedImportData.length > 10 && (
                            <div className="p-3 bg-slate-50 dark:bg-white/5 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                               + {processedImportData.length - 10} outros registros não listados no preview
                            </div>
                         )}
                      </div>
                   </div>
                 )}
              </div>

              <div className="p-8 border-t bg-slate-50 dark:bg-white/5 flex gap-3">
                 {importStep === 1 ? (
                   <>
                      <button onClick={() => setIsImportModalOpen(false)} className="btn-secondary flex-1">Cancelar</button>
                      <button 
                        disabled={!importFile || isSaving} 
                        onClick={processImportPreview} 
                        className="btn-primary flex-[2]"
                      >
                         {isSaving ? <Loader2 className="animate-spin" /> : <><Plus size={18} /> Analisar Planilha</>}
                      </button>
                   </>
                 ) : (
                   <>
                      <button onClick={() => setImportStep(1)} className="btn-secondary flex-1">Voltar</button>
                      <button 
                        disabled={isSaving} 
                        onClick={confirmImport} 
                        className="btn-primary flex-[2] bg-emerald-600 dark:bg-emerald-600 text-white"
                      >
                         {isSaving ? <Loader2 className="animate-spin" /> : <><Save size={18} /> Confirmar Importação Massiva</>}
                      </button>
                   </>
                 )}
              </div>
           </div>
        </div>
      )}

      {/* Confirmações */}
      <DuplicateWarningModal isOpen={!!duplicateFound} duplicate={duplicateFound} type={activeTab === 'receitas' ? 'receita' : 'despesa'} onConfirm={() => executeSave(pendingSavePayload)} onCancel={() => { setDuplicateFound(null); setPendingSavePayload(null); }} />
      
      <ConfirmDialog 
        isOpen={isDeleteConfirmOpen} 
        title="Excluir Lançamento?" 
        message="Esta ação é irreversível e afetará os saldos dos dashboards." 
        variant="danger" 
        onConfirm={handleDeleteIndividual} 
        onCancel={() => setIsDeleteConfirmOpen(false)} 
      />

      <ConfirmDialog 
        isOpen={isBulkDeleteConfirmOpen} 
        title="Excluir em Massa?" 
        message={`Você está prestes a apagar ${selectedIds.size} registros selecionados.`} 
        variant="danger" 
        onConfirm={handleBulkDelete} 
        onCancel={() => setIsBulkDeleteConfirmOpen(false)} 
      />
    </div>
  );
};

export default Transactions;
