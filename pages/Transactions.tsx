
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { FonteReceita, CategoriaDespesa, StatusGlosa } from '../types';
import { formatCurrency, formatDate, formatMonthYear } from '../utils/formatters';
import { parseFileData, processImportData } from '../utils/csvHelper';
import { Plus, Trash2, Search, X, ArrowUpCircle, ArrowDownCircle, Wallet, ChevronRight, Save, FileUp, FileSpreadsheet, CheckCircle2, AlertTriangle, Loader2, AlertCircle, Info, Table, ArrowRight } from 'lucide-react';

type Tab = 'receitas' | 'despesas' | 'rendimentos';

const Transactions: React.FC = () => {
  const { 
    oscs, projects, activeOscId, setActiveOscId,
    activeProjectId, setActiveProjectId, currentProject, 
    projectReceitas, projectDespesas, projectDadosMensais,
    addReceita, updateReceita, removeReceita, addReceitasBatch,
    addDespesa, updateDespesa, removeDespesa, addDespesasBatch,
    updateDadosMensais, removeDadosMensais, importTemplates
  } = useAppContext();
  
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState<Tab>('receitas');
  const [searchTerm, setSearchTerm] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [formData, setFormData] = useState<any>({}); 

  // --- States para Importação ---
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [importPreview, setImportPreview] = useState<any[]>([]);
  const [usedMapping, setUsedMapping] = useState<Record<string, string>>({});
  const [isProcessingImport, setIsProcessingImport] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const available = importTemplates.filter(t => t.type === activeTab);
    if (available.length > 0 && !selectedTemplateId) {
      setSelectedTemplateId(available[0].id);
    }
  }, [activeTab, importTemplates]);

  const filteredList = useMemo(() => {
    if (!currentProject) return [];
    let list: any[] = [];
    if (activeTab === 'receitas') list = projectReceitas;
    else if (activeTab === 'despesas') list = projectDespesas;
    else list = projectDadosMensais;

    return list.filter((item: any) => {
      const searchStr = (JSON.stringify(item) || '').toLowerCase();
      return searchStr.includes(searchTerm.toLowerCase());
    });
  }, [activeTab, projectReceitas, projectDespesas, projectDadosMensais, currentProject, searchTerm]);

  const handleOpenDrawer = (item?: any) => {
    setFormData(item || {
      data_credito: new Date().toISOString().slice(0, 10),
      data_pagamento: new Date().toISOString().slice(0, 10),
      mes_ano: new Date().toISOString().slice(0, 7),
      valor: '',
      rendimentos_financeiros: '',
      fonte: 'Municipal',
      categoria: 'Outras Despesas',
      status_glosa: StatusGlosa.REGULAR
    });
    setIsDrawerOpen(true);
  };

  const handleSave = async () => {
    if (!currentProject) return;
    try {
      const base = { ...formData, osc_id: currentProject.osc_id, project_id: currentProject.id };
      if (activeTab === 'receitas') {
        const payload = { ...base, valor: Number(formData.valor) };
        formData.id ? await updateReceita(formData.id, payload) : await addReceita(payload);
      } else if (activeTab === 'despesas') {
        const payload = { ...base, valor: Number(formData.valor) };
        formData.id ? await updateDespesa(formData.id, payload) : await addDespesa(payload);
      } else {
        const payload = { ...base, rendimentos_financeiros: Number(formData.rendimentos_financeiros) };
        await updateDadosMensais(payload);
      }
      setIsDrawerOpen(false);
      addToast('Lançamento salvo', 'success');
    } catch (e) {
      addToast('Erro ao salvar', 'error');
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const template = importTemplates.find(t => t.id === selectedTemplateId);
    
    if (!file || !currentProject) return;

    setIsProcessingImport(true);
    parseFileData(file, (rawData) => {
      if (!rawData || rawData.length === 0) {
          addToast('Arquivo vazio ou não reconhecido.', 'error');
          setIsProcessingImport(false);
          return;
      }

      try {
        const result = processImportData(
          rawData, 
          template?.mapping as any || {}, 
          activeTab === 'receitas' ? 'receitas' : 'despesas',
          currentProject.osc_id,
          currentProject.id,
          file.name
        );
        
        if (result.processed.length === 0) {
            addToast('Nenhum dado válido extraído. Verifique se as colunas de Data e Valor existem no seu arquivo.', 'error');
        } else {
            setImportPreview(result.processed);
            setUsedMapping(result.usedMapping);
            addToast(`${result.processed.length} registros prontos para importação.`, 'info');
        }
      } catch (err) {
        addToast('Erro ao ler conteúdo do arquivo.', 'error');
      } finally {
        setIsProcessingImport(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    });
  };

  const confirmImport = async () => {
    if (!importPreview.length || !currentProject) return;
    setIsProcessingImport(true);
    try {
      if (activeTab === 'receitas') await addReceitasBatch(importPreview);
      else await addDespesasBatch(importPreview);
      
      addToast(`${importPreview.length} lançamentos importados.`, 'success');
      setIsImportModalOpen(false);
      setImportPreview([]);
      setUsedMapping({});
    } catch (error) {
      addToast('Erro ao salvar no banco de dados.', 'error');
    } finally {
      setIsProcessingImport(false);
    }
  };

  if (!currentProject) return (
    <div className="flex flex-col items-center justify-center h-[60vh] text-slate-500 p-6 animate-fade-in">
       <div className="w-20 h-20 bg-slate-100 dark:bg-white/5 rounded-full flex items-center justify-center mb-6">
         <Wallet size={40} className="opacity-30" />
       </div>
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
      <div className="grid grid-cols-3 gap-3">
        <button onClick={() => {setActiveTab('receitas'); setImportPreview([]);}} className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center ${activeTab === 'receitas' ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-500' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-white/5'}`}>
          <ArrowUpCircle size={24} className={activeTab === 'receitas' ? 'text-emerald-600' : 'text-slate-400'} />
          <span className="text-xs font-bold mt-2">Receitas</span>
        </button>
        <button onClick={() => {setActiveTab('despesas'); setImportPreview([]);}} className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center ${activeTab === 'despesas' ? 'bg-red-50 dark:bg-red-500/10 border-red-500' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-white/5'}`}>
          <ArrowDownCircle size={24} className={activeTab === 'despesas' ? 'text-red-600' : 'text-slate-400'} />
          <span className="text-xs font-bold mt-2">Despesas</span>
        </button>
        <button onClick={() => {setActiveTab('rendimentos'); setImportPreview([]);}} className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center ${activeTab === 'rendimentos' ? 'bg-blue-50 dark:bg-blue-500/10 border-blue-500' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-white/5'}`}>
          <Wallet size={24} className={activeTab === 'rendimentos' ? 'text-blue-600' : 'text-slate-400'} />
          <span className="text-xs font-bold mt-2">Rendimentos</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
         <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input className="input-field pl-10" placeholder="Filtrar lançamentos..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
         </div>
         <div className="flex gap-2">
           <button onClick={() => setIsImportModalOpen(true)} className="btn-secondary py-3 flex-1 sm:flex-none">
             <FileUp size={18} /> Importar Arquivo
           </button>
           <button onClick={() => handleOpenDrawer()} className="btn-primary py-3 flex-1 sm:flex-none shadow-sky-500/10">
             <Plus size={18} /> Novo
           </button>
         </div>
      </div>

      <div className="card overflow-hidden dark:bg-slate-900">
         <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-white/5 text-slate-400 font-bold uppercase text-[10px]">
               <tr><th className="px-6 py-4">Data</th><th className="px-6 py-4">Descrição/Credor</th><th className="px-6 py-4 text-right">Valor</th><th className="w-10"></th></tr>
            </thead>
            <tbody className="divide-y dark:divide-white/5">
               {filteredList.length === 0 ? (
                  <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-400 italic">Nenhum lançamento encontrado.</td></tr>
               ) : filteredList.map(item => (
                 <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer transition-colors" onClick={() => handleOpenDrawer(item)}>
                    <td className="px-6 py-4 font-mono text-xs text-slate-500">{formatDate(item.data_credito || item.data_pagamento) || formatMonthYear(item.mes_ano)}</td>
                    <td className="px-6 py-4 font-bold dark:text-white">{item.descricao || item.credor || 'Rendimento Financeiro'}</td>
                    <td className={`px-6 py-4 text-right font-bold ${activeTab === 'receitas' ? 'text-emerald-600' : activeTab === 'despesas' ? 'text-red-500' : 'text-blue-600'}`}>{formatCurrency(item.valor || item.rendimentos_financeiros)}</td>
                    <td className="px-6 py-4"><ChevronRight size={16} className="text-slate-200" /></td>
                 </tr>
               ))}
            </tbody>
         </table>
      </div>

      {isImportModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-scale-in">
            <div className="px-8 py-6 border-b dark:border-white/10 flex justify-between items-center bg-slate-50 dark:bg-white/5">
               <div>
                  <h3 className="text-xl font-bold dark:text-white">Importação com Mapeamento</h3>
                  <p className="text-xs text-slate-500 uppercase font-bold tracking-widest mt-1">Conferência de colunas e dados</p>
               </div>
               <button onClick={() => {setIsImportModalOpen(false); setImportPreview([]);}} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 rounded-full transition-colors"><X size={24} /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
              {!importPreview.length && (
                <div className="space-y-6">
                  <div className="bg-sky-50 dark:bg-sky-500/10 p-6 rounded-2xl border border-sky-100 dark:border-sky-500/20 flex gap-4">
                    <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-xl flex items-center justify-center text-sky-600 shadow-sm"><FileSpreadsheet size={24}/></div>
                    <div>
                      <h4 className="font-bold text-sky-900 dark:text-sky-400">Como funciona?</h4>
                      <p className="text-sm text-sky-700 dark:text-sky-300 leading-relaxed">Carregue seu arquivo. O Nexos identificará automaticamente qual coluna do seu arquivo corresponde a qual campo do sistema (Data, Valor, etc).</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="form-label">Modelo de Auxílio (Opcional)</label>
                      <select className="input-field" value={selectedTemplateId} onChange={(e) => setSelectedTemplateId(e.target.value)}>
                        <option value="">Busca Inteligente (Sugerido)</option>
                        {importTemplates.filter(t => t.type === activeTab).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="form-label">Arquivo (CSV ou JSON)</label>
                      <button onClick={() => fileInputRef.current?.click()} className="btn-secondary w-full py-3 border-dashed border-2">
                        {isProcessingImport ? <Loader2 className="animate-spin" size={18} /> : <><FileUp size={18} /> Selecionar Arquivo</>}
                      </button>
                      <input type="file" accept=".csv,.json" className="hidden" ref={fileInputRef} onChange={handleFileImport} />
                    </div>
                  </div>
                </div>
              )}

              {importPreview.length > 0 && (
                <div className="space-y-10 animate-fade-in">
                  {/* QUADRO DE MAPEAMENTO DETALHADO */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 px-1">
                       <Table className="text-sky-600" size={18} />
                       <h4 className="font-bold text-slate-800 dark:text-white uppercase text-xs tracking-wider">Mapeamento Identificado</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                       {Object.entries(usedMapping).map(([sysField, csvHeader]) => (
                         <div key={sysField} className="bg-slate-50 dark:bg-white/5 p-4 rounded-xl border dark:border-white/10 flex flex-col justify-between">
                            <span className="text-[10px] font-bold text-slate-400 uppercase mb-1">{sysField.replace('_', ' ')}</span>
                            <div className="flex items-center gap-2">
                               <ArrowRight size={12} className="text-sky-500" />
                               <span className="text-sm font-bold dark:text-white truncate" title={csvHeader}>{csvHeader}</span>
                            </div>
                            <span className="text-[9px] text-emerald-600 font-bold mt-2 flex items-center gap-1"><CheckCircle2 size={10}/> Vinculado</span>
                         </div>
                       ))}
                    </div>
                  </div>

                  {/* TABELA DE PREVIEW DE DADOS */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between px-1">
                       <div className="flex items-center gap-2">
                          <CheckCircle2 className="text-emerald-500" size={18} />
                          <h4 className="font-bold dark:text-white uppercase text-xs tracking-wider">Dados Extraídos ({importPreview.length})</h4>
                       </div>
                    </div>
                    <div className="border dark:border-white/10 rounded-2xl overflow-hidden shadow-sm">
                      <table className="w-full text-left text-xs">
                         <thead className="bg-slate-50 dark:bg-white/5 text-slate-500 font-bold uppercase">
                            <tr><th className="px-4 py-3">Data Interpretada</th><th className="px-4 py-3">Descrição/Credor</th><th className="px-4 py-3 text-right">Valor</th></tr>
                         </thead>
                         <tbody className="divide-y dark:divide-white/5">
                            {importPreview.slice(0, 15).map((p, i) => (
                               <tr key={i}>
                                  <td className="px-4 py-3 font-mono font-bold text-slate-800 dark:text-slate-200">{formatDate(p.data_credito || p.data_pagamento)}</td>
                                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400 truncate max-w-[300px]">{p.descricao || p.credor}</td>
                                  <td className="px-4 py-3 text-right font-bold text-emerald-600">{formatCurrency(p.valor)}</td>
                               </tr>
                            ))}
                            {importPreview.length > 15 && (
                               <tr><td colSpan={3} className="px-4 py-3 text-center text-slate-400 italic bg-slate-50/50">... e mais {importPreview.length - 15} registros</td></tr>
                            )}
                         </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-8 border-t dark:border-white/10 bg-slate-50 dark:bg-white/5 flex gap-3">
               <button onClick={() => {setImportPreview([]); setUsedMapping({});}} className="btn-secondary py-3 flex-1">Limpar e Recomeçar</button>
               <button onClick={confirmImport} disabled={!importPreview.length || isProcessingImport} className="btn-primary py-3 flex-[2]">
                  {isProcessingImport ? <Loader2 className="animate-spin" /> : <><Save size={18}/> Confirmar Importação</>}
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Transactions;
