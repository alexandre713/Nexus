import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { StatusGlosa, FonteReceita, CategoriaDespesa, GlosaImportPreviewItem, Despesa } from '../types';
import { formatCurrency, formatDate, roundFinancial } from '../utils/formatters';
import { parseFileData, identifyHeaders } from '../utils/csvHelper';
import { 
  AlertOctagon, CheckCircle2, ArrowRightLeft, ShieldAlert, Save, X, 
  Calculator, DollarSign, FileUp, Loader2, Table, Info, Database, PlusCircle, Scale
} from 'lucide-react';
import { useToast } from '../context/ToastContext';

const GlosaAnalysis: React.FC = () => {
  const { projectDespesas, updateDespesa, addDespesasBatch, currentProject } = useAppContext();
  const { addToast } = useToast();
  
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [editGlosaVal, setEditGlosaVal] = useState<string>('');
  const [editDevolucaoVal, setEditDevolucaoVal] = useState<string>('');

  const [importPreview, setImportPreview] = useState<GlosaImportPreviewItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const glosadas = projectDespesas.filter(d => d.status_glosa !== StatusGlosa.REGULAR);
  const regular = projectDespesas.filter(d => d.status_glosa === StatusGlosa.REGULAR);

  const totalGlosado = glosadas.reduce((a, b) => a + (b.glosa_valor || 0), 0);
  const totalDevolvido = glosadas.reduce((a, b) => a + (b.devolucao_valor || 0), 0);
  const saldoPendente = roundFinancial(totalGlosado - totalDevolvido);

  const selected = projectDespesas.find(d => d.id === selectedId);

  useEffect(() => {
    if (selected) {
      setEditGlosaVal(selected.glosa_valor?.toString() || '0');
      setEditDevolucaoVal(selected.devolucao_valor?.toString() || '0');
    }
  }, [selectedId, selected]);

  const handleUpdate = async (status: StatusGlosa) => {
    if (!selected) return;

    const vGlosa = roundFinancial(parseFloat(editGlosaVal.replace(',', '.')) || 0);
    const vDevolucao = roundFinancial(parseFloat(editDevolucaoVal.replace(',', '.')) || 0);

    try {
      await updateDespesa(selected.id, { 
        status_glosa: status, 
        glosa_valor: vGlosa,
        devolucao_valor: vDevolucao 
      });
      
      addToast('Regularização processada com sucesso!', 'success');
      setSelectedId(null);
    } catch (error) {
      addToast('Erro ao atualizar registro.', 'error');
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentProject) return;

    setIsProcessing(true);
    parseFileData(file, (rawData) => {
      if (rawData.length === 0) {
        addToast('Arquivo vazio ou inválido.', 'error');
        setIsProcessing(false);
        return;
      }

      const headers = Object.keys(rawData[0] || {});
      
      const mapping = identifyHeaders(headers, {
        'glosa_valor': 'Valor',
        'devolucao_valor': 'Devolução',
        'glosa_tipo': 'Tipo de glosa'
      }, ['glosa_valor', 'devolucao_valor', 'glosa_tipo']);
      
      const processed: GlosaImportPreviewItem[] = rawData.map(row => {
        const tipoGlosa = String(row[mapping['glosa_tipo']] || 'Não informado').trim();
        const valGlosa = roundFinancial(parseFloat(String(row[mapping['glosa_valor']] || '0').replace('R$', '').replace('.', '').replace(',', '.')));
        const valDevol = roundFinancial(parseFloat(String(row[mapping['devolucao_valor']] || '0').replace('R$', '').replace('.', '').replace(',', '.')));
        const saldo = roundFinancial(valGlosa - valDevol);

        return {
          tipo: tipoGlosa,
          glosa: valGlosa,
          devolucao: valDevol,
          saldo: saldo,
          isValid: valGlosa > 0 || valDevol > 0
        };
      });

      setImportPreview(processed);
      setIsProcessing(false);
      addToast('Planilha carregada com sucesso.', 'success');
    });
  };

  const confirmBulkImport = async () => {
    const validItems = importPreview.filter(p => p.isValid);
    if (validItems.length === 0) {
      addToast('Nenhum dado válido para importar.', 'warning');
      return;
    }

    setIsProcessing(true);
    try {
      const newEntries = validItems.map(item => ({
        osc_id: currentProject?.osc_id || '',
        project_id: currentProject?.id || '',
        data_pagamento: new Date().toISOString().split('T')[0],
        credor: `GLOSA IMPORTADA: ${item.tipo}`,
        valor: item.glosa, 
        categoria: CategoriaDespesa.OUTRAS,
        fonte: FonteReceita.MUNICIPAL,
        status_glosa: item.devolucao >= item.glosa ? StatusGlosa.GLOSADA_DEVOLVIDA : StatusGlosa.GLOSADA_PENDENTE,
        glosa_valor: item.glosa,
        devolucao_valor: item.devolucao,
        observacao_glosa: `Importado via CSV: ${item.tipo}`,
        conciliado: false,
        tipo_documento: 'OUTROS',
        numero_documento: 'IMPORT-CSV'
      }));

      await addDespesasBatch(newEntries as any);
      
      addToast(`${newEntries.length} glosas importadas com sucesso!`, 'success');
      setIsImportModalOpen(false);
      setImportPreview([]);
    } catch (error) {
      addToast('Erro ao importar glosas.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!currentProject) return (
    <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400">
      <AlertOctagon size={64} className="mb-4 opacity-20" />
      <h2 className="text-xl font-bold">Selecione um projeto para gerenciar glosas</h2>
    </div>
  );

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <AlertOctagon className="text-amber-500" /> Gestão de Glosas e Restituições
          </h2>
          <p className="text-slate-500 text-sm mt-1">Monitoramento de conformidade do Ajuste {currentProject.numero_ajuste}</p>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <button 
            onClick={() => setIsImportModalOpen(true)}
            className="btn-secondary flex-1 md:flex-none border-dashed border-2 hover:border-sky-500 hover:text-sky-600"
          >
            <FileUp size={18} /> Importar CSV de Glosas
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="p-6 bg-amber-50 dark:bg-amber-500/10 rounded-2xl border border-amber-200 dark:border-amber-500/20 shadow-sm">
          <p className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase mb-2">Total Glosado</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(totalGlosado)}</p>
        </div>
        <div className="p-6 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl border border-emerald-200 dark:border-emerald-500/20 shadow-sm">
          <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase mb-2">Total Devolvido</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(totalDevolvido)}</p>
        </div>
        <div className="p-6 bg-rose-50 dark:bg-rose-500/10 rounded-2xl border border-rose-200 dark:border-rose-500/20 shadow-sm">
          <p className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase mb-2">Saldo a Recuperar</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(saldoPendente)}</p>
        </div>
        <div className="p-6 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm">
          <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">Volume Regularizado</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(regular.reduce((a, b) => a + (b.valor || 0), 0))}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 card overflow-hidden dark:bg-slate-900 flex flex-col h-[600px]">
          <div className="p-5 border-b dark:border-white/5 bg-slate-50/50 dark:bg-white/5 flex justify-between items-center">
            <h3 className="font-bold dark:text-white flex items-center gap-2">
              <ShieldAlert size={18} className="text-amber-500"/> Registros de Glosa
            </h3>
            <span className="text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full">
              {glosadas.length} itens ativos
            </span>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar divide-y dark:divide-white/5">
            {glosadas.length === 0 ? (
               <div className="flex flex-col items-center justify-center h-full text-slate-400 opacity-50">
                  <CheckCircle2 size={48} className="mb-2" />
                  <p>Nenhuma glosa registrada.</p>
               </div>
            ) : glosadas.map(d => (
              <div 
                key={d.id} 
                className={`p-4 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer transition-colors ${selectedId === d.id ? 'bg-sky-50 dark:bg-sky-500/10 ring-1 ring-inset ring-sky-500/30' : ''}`} 
                onClick={() => setSelectedId(d.id)}
              >
                <div className="flex justify-between mb-1">
                   <p className="font-bold text-sm dark:text-white truncate max-w-[250px]">{d.credor}</p>
                   <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                     d.status_glosa === StatusGlosa.GLOSADA_PENDENTE ? 'bg-amber-100 text-amber-700' : 
                     d.status_glosa === StatusGlosa.GLOSADA_DEVOLVIDA ? 'bg-emerald-100 text-emerald-700' :
                     'bg-slate-100 text-slate-700'
                   }`}>
                     {d.status_glosa}
                   </span>
                </div>
                <div className="flex justify-between items-center mt-1">
                   <p className="text-[10px] text-slate-400 font-mono">Data: {formatDate(d.data_pagamento)}</p>
                   <div className="text-right">
                      <div className="flex gap-3 text-[10px] font-bold">
                        <span className="text-amber-600">Glosa: {formatCurrency(d.glosa_valor)}</span>
                        <span className="text-emerald-600">Dev.: {formatCurrency(d.devolucao_valor)}</span>
                        <span className="text-slate-900 dark:text-white border-l pl-3">Saldo: {formatCurrency((d.glosa_valor || 0) - (d.devolucao_valor || 0))}</span>
                      </div>
                   </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6 h-fit dark:bg-slate-900 border-t-4 border-t-sky-500 shadow-xl">
          <h3 className="font-bold dark:text-white mb-6 flex items-center gap-2">
            <ArrowRightLeft size={18} className="text-sky-500" /> Detalhes e Ajustes
          </h3>
          
          {selected ? (
            <div className="space-y-6 animate-fade-in">
               <div className="p-4 bg-slate-50 dark:bg-white/5 rounded-xl border dark:border-white/10 text-xs">
                  <p className="font-bold text-slate-400 uppercase mb-2">Identificação</p>
                  <p className="font-bold dark:text-white mb-1">{selected.credor}</p>
                  <p className="text-slate-500 mb-3 italic">{selected.observacao_glosa || 'Sem observações'}</p>
                  <div className="pt-2 border-t dark:border-white/5 flex justify-between">
                     <span className="text-slate-400 uppercase font-bold text-[9px]">Saldo Atual:</span>
                     <span className="font-bold text-rose-500 text-sm">{formatCurrency((selected.glosa_valor || 0) - (selected.devolucao_valor || 0))}</span>
                  </div>
               </div>

               <div className="space-y-4">
                  <div>
                    <label className="form-label">Valor Glosado (R$)</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                         <Calculator size={14} />
                      </div>
                      <input 
                        type="text"
                        className="input-field pl-9 font-mono"
                        placeholder="0,00"
                        value={editGlosaVal}
                        onChange={e => setEditGlosaVal(e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="form-label">Valor Devolvido (R$)</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-500">
                         <DollarSign size={14} />
                      </div>
                      <input 
                        type="text"
                        className="input-field pl-9 font-mono border-emerald-200 dark:border-emerald-500/20"
                        placeholder="0,00"
                        value={editDevolucaoVal}
                        onChange={e => setEditDevolucaoVal(e.target.value)}
                      />
                    </div>
                  </div>
               </div>

               <div className="space-y-3 pt-4 border-t dark:border-white/5">
                  <button onClick={() => handleUpdate(StatusGlosa.GLOSADA_DEVOLVIDA)} className="w-full btn-primary bg-emerald-600 hover:bg-emerald-700 text-xs"><Save size={16} /> Confirmar Devolução Integral</button>
                  <button onClick={() => handleUpdate(StatusGlosa.GLOSADA_JUSTIFICADA)} className="w-full btn-secondary text-xs">Aceitar Justificativa</button>
                  <button onClick={() => { setEditGlosaVal('0'); setEditDevolucaoVal('0'); handleUpdate(StatusGlosa.REGULAR); }} className="w-full py-2 text-[10px] font-bold text-slate-400 hover:text-red-500 uppercase flex items-center justify-center gap-1"><X size={12} /> Remover Glosa</button>
               </div>
            </div>
          ) : (
            <div className="py-20 text-center space-y-4">
               <div className="w-16 h-16 bg-slate-100 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto text-slate-300">
                  <ShieldAlert size={32} />
               </div>
               <p className="text-xs text-slate-400 px-6 leading-relaxed">Selecione uma glosa para editar ou importe uma nova planilha.</p>
            </div>
          )}
        </div>
      </div>

      {isImportModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-5xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-scale-in">
            <div className="px-8 py-6 border-b dark:border-white/10 flex justify-between items-center bg-slate-50 dark:bg-white/5">
               <div>
                  <h3 className="text-xl font-bold dark:text-white flex items-center gap-2"><Table className="text-sky-500" /> Importar Glosas do CSV</h3>
                  <p className="text-xs text-slate-500 uppercase font-bold tracking-widest mt-1">Cabeçalhos: Tipo de glosa, Valor, Devolução</p>
               </div>
               <button onClick={() => { setIsImportModalOpen(false); setImportPreview([]); }} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 rounded-full transition-colors"><X size={24} /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
              {importPreview.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed rounded-3xl border-slate-200 dark:border-white/10 hover:border-sky-500 transition-colors group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                   <input type="file" ref={fileInputRef} className="hidden" accept=".csv" onChange={handleFileImport} />
                   <div className="w-16 h-16 bg-sky-50 dark:bg-sky-500/10 rounded-full flex items-center justify-center text-sky-500 mb-4 group-hover:scale-110 transition-transform">
                      <FileUp size={32} />
                   </div>
                   <h4 className="font-bold text-slate-700 dark:text-white">Selecione o arquivo CSV de Auditoria</h4>
                   <p className="text-sm text-slate-400 mt-2">O sistema calculará o saldo automaticamente.</p>
                </div>
              ) : (
                <div className="space-y-6">
                   <div className="p-4 bg-sky-50 dark:bg-sky-500/10 rounded-xl border border-sky-100 flex items-center gap-3">
                      <Info className="text-sky-500" size={20} />
                      <p className="text-xs text-sky-800 dark:text-sky-300 font-medium">Detectamos {importPreview.length} registros. O sistema calculou o saldo individual de cada glosa para conferência.</p>
                   </div>

                   <div className="border rounded-2xl overflow-hidden shadow-sm">
                      <table className="w-full text-left text-xs">
                         <thead className="bg-slate-50 dark:bg-white/5 text-slate-500 font-bold uppercase">
                            <tr>
                               <th className="px-4 py-3">Tipo de Glosa</th>
                               <th className="px-4 py-3 text-right">Valor Glosa</th>
                               <th className="px-4 py-3 text-right">Valor Devolução</th>
                               <th className="px-4 py-3 text-right">Saldo da Glosa</th>
                            </tr>
                         </thead>
                         <tbody className="divide-y dark:divide-white/5">
                            {importPreview.map((p, i) => (
                               <tr key={i} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                                  <td className="px-4 py-3 font-medium">{p.tipo}</td>
                                  <td className="px-4 py-3 text-right font-bold text-amber-600">{formatCurrency(p.glosa)}</td>
                                  <td className="px-4 py-3 text-right font-bold text-emerald-600">{formatCurrency(p.devolucao)}</td>
                                  <td className={`px-4 py-3 text-right font-bold ${p.saldo > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                                    {formatCurrency(p.saldo)}
                                  </td>
                               </tr>
                            ))}
                         </tbody>
                      </table>
                   </div>
                </div>
              )}
            </div>

            <div className="p-8 border-t dark:border-white/10 bg-slate-50 dark:bg-white/5 flex gap-3">
               <button onClick={() => { setIsImportModalOpen(false); setImportPreview([]); }} className="btn-secondary py-3 flex-1">Cancelar</button>
               <button 
                  disabled={isProcessing || importPreview.length === 0}
                  onClick={confirmBulkImport}
                  className="btn-primary py-3 flex-[2] bg-slate-900 text-white shadow-xl shadow-slate-900/20"
               >
                  {isProcessing ? <Loader2 className="animate-spin" /> : <><PlusCircle size={18}/> Processar e Salvar Lote</>}
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GlosaAnalysis;
