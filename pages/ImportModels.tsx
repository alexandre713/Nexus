
import React, { useState, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { parseFileData } from '../utils/csvHelper';
import { FileInput, Plus, Trash2, Save, FileSpreadsheet, ArrowRight, X, Table, FileText, CheckCircle2 } from 'lucide-react';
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
        // Coleta chaves do primeiro objeto (funciona para JSON e CSV)
        const headers = Object.keys(data[0]).filter(h => h.trim() !== '');
        setFileHeaders(headers);
        addToast('Campos do arquivo detectados', 'success');
      } else {
        addToast('Não foi possível ler os campos do arquivo', 'error');
      }
    });
  };

  const handleMappingChange = (systemKey: string, fileKey: string) => {
    setNewTemplate(prev => ({
      ...prev,
      mapping: { ...(prev.mapping as any), [systemKey]: fileKey }
    }));
  };

  const handleSaveTemplate = () => {
    if (!newTemplate.name) {
      addToast('Digite um nome para o modelo', 'warning');
      return;
    }
    addImportTemplate({
      name: newTemplate.name!,
      type: newTemplate.type || 'despesas',
      mapping: newTemplate.mapping || {}
    } as any);
    setShowForm(false);
    setNewTemplate({ type: 'despesas', mapping: {} });
    setFileHeaders([]);
  };

  const activeFields = newTemplate.type === 'receitas' ? SYSTEM_FIELDS_RECEITA : SYSTEM_FIELDS_DESPESA;

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
             <FileInput className="text-sky-600" /> Modelos de Importação
          </h2>
          <p className="text-slate-500 text-sm">Configure modelos para arquivos JSON ou CSV.</p>
        </div>
        {!showForm && <button onClick={() => setShowForm(true)} className="btn-primary"><Plus size={18} /> Novo Modelo</button>}
      </div>

      {showForm && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-white/5 overflow-hidden animate-fade-in">
          <div className="p-8 space-y-8">
            <div className="grid grid-cols-2 gap-8">
               <div className="space-y-2">
                 <label className="form-label">Nome do Modelo</label>
                 <input className="input-field" placeholder="Ex: Exportação Sistema Legado" value={newTemplate.name || ''} onChange={e => setNewTemplate({...newTemplate, name: e.target.value})} />
               </div>
               <div className="space-y-2">
                 <label className="form-label">Tipo</label>
                 <select className="input-field" value={newTemplate.type} onChange={e => setNewTemplate({...newTemplate, type: e.target.value as any})}>
                   <option value="receitas">Receitas</option>
                   <option value="despesas">Despesas</option>
                 </select>
               </div>
            </div>

            <div className={`p-8 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center group ${fileHeaders.length > 0 ? 'border-emerald-200 bg-emerald-50/10' : 'border-slate-200'}`}>
               <input type="file" accept=".csv,.json" ref={fileInputRef} onChange={handleFileUpload} className="hidden" id="sample-upload" />
               <label htmlFor="sample-upload" className="btn-secondary cursor-pointer">Carregar Amostra (JSON/CSV)</label>
               {fileHeaders.length > 0 && (
                 <div className="mt-4 flex flex-wrap gap-2 justify-center">
                    {fileHeaders.map(h => <span key={h} className="text-[10px] bg-white dark:bg-slate-800 border px-2 py-1 rounded font-mono">{h}</span>)}
                 </div>
               )}
            </div>

            {fileHeaders.length > 0 && (
              <div className="border rounded-xl overflow-hidden">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 dark:bg-white/5">
                    <tr><th className="px-6 py-4">Campo Sistema</th><th className="px-6 py-4">Chave no seu JSON/CSV</th></tr>
                  </thead>
                  <tbody className="divide-y">
                    {activeFields.map(field => (
                      <tr key={field.key}>
                        <td className="px-6 py-4 font-bold">{field.label}</td>
                        <td className="px-6 py-4">
                          <select className="input-field py-2" value={(newTemplate.mapping as any)?.[field.key] || ''} onChange={(e) => handleMappingChange(field.key, e.target.value)}>
                            <option value="">(Ignorar)</option>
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
          <div className="p-8 bg-slate-50 dark:bg-white/5 border-t flex justify-end gap-3"><button onClick={() => setShowForm(false)} className="btn-secondary">Cancelar</button><button onClick={handleSaveTemplate} className="btn-primary">Salvar Modelo</button></div>
        </div>
      )}

      {/* Listagem de modelos existente... */}
      {!showForm && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
           {importTemplates.map(t => (
             <div key={t.id} className="card p-6">
                <h3 className="font-bold">{t.name}</h3>
                <p className="text-xs text-slate-500 uppercase mt-2">{t.type}</p>
                <button onClick={() => removeImportTemplate(t.id)} className="mt-4 text-red-500"><Trash2 size={18}/></button>
             </div>
           ))}
        </div>
      )}
    </div>
  );
};

export default ImportModels;
