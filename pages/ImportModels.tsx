
import React, { useState, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { parseFileData } from '../utils/csvHelper';
import { FileInput, Plus, Trash2, Save, FileSpreadsheet, ArrowRight, X, Table, FileText, CheckCircle2, AlertTriangle } from 'lucide-react';
import { ImportTemplate } from '../types';
import ConfirmDialog from '../components/ConfirmDialog';

const SYSTEM_FIELDS_RECEITA = [
  { key: 'data_credito', label: 'Data do Crédito' },
  { key: 'numero_empenho', label: 'Nº Empenho' },
  { key: 'descricao', label: 'Descrição' },
  { key: 'valor', label: 'Valor (R$)' },
  { key: 'fonte', label: 'Fonte de Recurso' },
];

const SYSTEM_FIELDS_DESPESA = [
  { key: 'data_pagamento', label: 'Data Pagamento' },
  { key: 'tipo_documento', label: 'Tipo Documento' },
  { key: 'numero_documento', label: 'Nº Documento' },
  { key: 'credor', label: 'Credor / Fornecedor' },
  { key: 'valor', label: 'Valor (R$)' },
  { key: 'categoria', label: 'Categoria' },
  { key: 'fonte', label: 'Fonte de Recurso' },
];

const ImportModels: React.FC = () => {
  const { importTemplates, addImportTemplate, removeImportTemplate } = useAppContext();
  const { addToast } = useToast();
  
  const [showForm, setShowForm] = useState(false);
  const [newTemplate, setNewTemplate] = useState<Partial<ImportTemplate>>({
    type: 'despesas',
    mapping: {}
  });
  const [fileHeaders, setFileHeaders] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [confirmDelete, setConfirmDelete] = useState<{ isOpen: boolean; id: string | null }>({ isOpen: false, id: null });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    parseFileData(file, (data) => {
      if (data && data.length > 0) {
        const headers = Object.keys(data[0]).filter(h => h.trim() !== '');
        setFileHeaders(headers);
        addToast('Cabeçalhos mapeados!', 'success');
      } else {
        addToast('Arquivo sem dados legíveis.', 'error');
      }
    });
  };

  const handleMappingChange = (systemKey: string, fileKey: string) => {
    setNewTemplate(prev => ({
      ...prev,
      mapping: { ...(prev.mapping as any), [systemKey]: fileKey }
    }));
  };

  const handleSaveTemplate = async () => {
    if (!newTemplate.name) return addToast('Nome obrigatório.', 'warning');
    await addImportTemplate({
      name: newTemplate.name!,
      type: newTemplate.type || 'despesas',
      mapping: newTemplate.mapping || {}
    } as any);
    addToast('Modelo salvo.', 'success');
    setShowForm(false);
    setNewTemplate({ type: 'despesas', mapping: {} });
    setFileHeaders([]);
  };

  const handleDeleteModel = async () => {
    if (confirmDelete.id) {
        await removeImportTemplate(confirmDelete.id);
        addToast('Modelo removido.', 'success');
        setConfirmDelete({ isOpen: false, id: null });
    }
  };

  const activeFields = newTemplate.type === 'receitas' ? SYSTEM_FIELDS_RECEITA : SYSTEM_FIELDS_DESPESA;

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-8 rounded-3xl border-2">
        <div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tight flex items-center gap-2">
             <FileSpreadsheet className="text-sky-600" /> Inteligência de Dados
          </h2>
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">Mapeamento de Integrações Customizadas</p>
        </div>
        {!showForm && <button onClick={() => setShowForm(true)} className="btn-primary px-8"><Plus size={18} /> Novo Modelo</button>}
      </div>

      {showForm && (
        <div className="card animate-fade-in overflow-hidden">
          <div className="p-8 space-y-8">
            <div className="grid grid-cols-2 gap-8">
               <div className="space-y-2">
                 <label className="form-label">Nome do Modelo</label>
                 <input className="input-field" placeholder="Ex: Planilha do RH" value={newTemplate.name || ''} onChange={e => setNewTemplate({...newTemplate, name: e.target.value})} />
               </div>
               <div className="space-y-2">
                 <label className="form-label">Tipo de Movimentação</label>
                 <select className="input-field" value={newTemplate.type} onChange={e => setNewTemplate({...newTemplate, type: e.target.value as any})}>
                   <option value="receitas">Receitas / Entradas</option>
                   <option value="despesas">Despesas / Pagamentos</option>
                 </select>
               </div>
            </div>

            <div className={`p-8 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center ${fileHeaders.length > 0 ? 'bg-sky-50 dark:bg-sky-500/5 border-sky-200' : 'border-slate-200'}`}>
               <input type="file" accept=".csv,.json" ref={fileInputRef} onChange={handleFileUpload} className="hidden" id="sample-upload" />
               <label htmlFor="sample-upload" className="btn-secondary cursor-pointer px-10 border-2">Carregar Amostra</label>
               {fileHeaders.length > 0 && (
                 <div className="mt-6 flex flex-wrap gap-2 justify-center">
                    {fileHeaders.map(h => <span key={h} className="text-[9px] font-black uppercase bg-white dark:bg-slate-800 border px-3 py-1.5 rounded-lg shadow-sm">{h}</span>)}
                 </div>
               )}
            </div>

            {fileHeaders.length > 0 && (
              <div className="border-2 rounded-2xl overflow-hidden">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 dark:bg-white/5 font-black uppercase text-[10px]">
                    <tr><th className="px-6 py-4">Campo Nexos</th><th className="px-6 py-4">Coluna no Arquivo</th></tr>
                  </thead>
                  <tbody className="divide-y font-bold">
                    {activeFields.map(field => (
                      <tr key={field.key}>
                        <td className="px-6 py-4 dark:text-white">{field.label}</td>
                        <td className="px-6 py-4">
                          <select className="input-field py-2 text-xs" value={(newTemplate.mapping as any)?.[field.key] || ''} onChange={(e) => handleMappingChange(field.key, e.target.value)}>
                            <option value="">(Não Mapear)</option>
                            {fileHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div className="p-8 bg-slate-50 dark:bg-white/5 border-t flex justify-end gap-3"><button onClick={() => setShowForm(false)} className="btn-secondary px-8">Cancelar</button><button onClick={handleSaveTemplate} className="btn-primary px-10">Finalizar Mapeamento</button></div>
        </div>
      )}

      {!showForm && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
           {importTemplates.map(t => (
             <div key={t.id} className="card p-6 flex flex-col justify-between group hover:border-sky-500 transition-all">
                <div>
                    <h3 className="font-black dark:text-white text-lg">{t.name}</h3>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1 bg-slate-100 dark:bg-white/5 inline-block px-2 py-0.5 rounded">{t.type}</p>
                </div>
                <button onClick={() => setConfirmDelete({ isOpen: true, id: t.id })} className="mt-6 flex items-center gap-2 text-[10px] font-black text-rose-500 uppercase hover:text-rose-600 transition-colors">
                    <Trash2 size={14}/> Remover Modelo
                </button>
             </div>
           ))}
           {importTemplates.length === 0 && <div className="col-span-full py-20 text-center text-slate-400 font-bold uppercase text-xs tracking-widest border-2 border-dashed rounded-3xl opacity-50">Nenhum modelo customizado cadastrado.</div>}
        </div>
      )}

      <ConfirmDialog isOpen={confirmDelete.isOpen} title="Remover Modelo?" message="O mapeamento será excluído permanentemente." variant="danger" onConfirm={handleDeleteModel} onCancel={() => setConfirmDelete({ isOpen: false, id: null })} />
    </div>
  );
};

export default ImportModels;
