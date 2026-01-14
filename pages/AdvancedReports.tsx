
import React, { useState, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate, roundFinancial, safeSum } from '../utils/formatters';
import { FileText, Printer, Building2, Eye, Loader2, Sparkles } from 'lucide-react';
import { CategoriaDespesa, FonteReceita } from '../types';
import { 
  generateRP10Docx, 
  downloadRP10Docx, 
  generateRP10Filename 
} from '../utils/rp10DocxGenerator';
import { generateRP10Html, printRP10Html } from '../utils/rp10HtmlGenerator';

const AdvancedReports: React.FC = () => {
  const { 
    currentOsc, currentProject, 
    oscProjects, oscReceitas, oscDespesas, oscDadosMensais,
    projectReceitas, projectDespesas, projectDadosMensais,
    systemSettings
  } = useAppContext();
  
  const { addToast } = useToast();
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedFonte, setSelectedFonte] = useState<string>('all');
  const [scope, setScope] = useState<'project' | 'global'>(currentProject ? 'project' : 'global');
  const [isExporting, setIsExporting] = useState(false);

  // Mapeamento Categorias TCESP para o Relatório RP-10
  const tcespCategories = [
    { label: "Recursos humanos (5)", systemCats: [CategoriaDespesa.RH] },
    { label: "Recursos humanos (6)", systemCats: [CategoriaDespesa.TERCEIROS] },
    { label: "Medicamentos", systemCats: [CategoriaDespesa.MEDICAMENTOS] },
    { label: "Material médico e hospitalar (*)", systemCats: [CategoriaDespesa.MATERIAL_MEDICO] },
    { label: "Gêneros alimentícios", systemCats: [CategoriaDespesa.ALIMENTICIOS] },
    { label: "Outros materiais de consumo", systemCats: [CategoriaDespesa.MAT_CONSUMO] },
    { label: "Serviços médicos (*)", systemCats: [CategoriaDespesa.SERV_MEDICOS] },
    { label: "Outros serviços de terceiros", systemCats: [] },
    { label: "Locação de imóveis", systemCats: [CategoriaDespesa.LOCACAO_IMOVEIS] },
    { label: "Locações diversas", systemCats: [CategoriaDespesa.LOCACOES_DIVERSAS] },
    { label: "Utilidades públicas (7)", systemCats: [CategoriaDespesa.UTILIDADES] },
    { label: "Combustível", systemCats: [CategoriaDespesa.COMBUSTIVEL] },
    { label: "Bens e materiais permanentes", systemCats: [CategoriaDespesa.BENS_PERMANENTES] },
    { label: "Obras", systemCats: [CategoriaDespesa.OBRAS] },
    { label: "Despesas financeiras e bancárias", systemCats: [CategoriaDespesa.FINANCEIRAS] },
    { label: "Outras despesas", systemCats: [CategoriaDespesa.OUTRAS] }
  ];

  const rp10Data = useMemo(() => {
    if (!currentOsc) return null;
    const baseReceitas = scope === 'project' ? projectReceitas : oscReceitas;
    const baseDespesas = scope === 'project' ? projectDespesas : oscDespesas;
    const baseMensais = scope === 'project' ? projectDadosMensais : oscDadosMensais;
    const baseProjects = scope === 'project' && currentProject ? [currentProject] : oscProjects;

    const startDate = selectedMonth === 'all' ? `${selectedYear}-01-01` : `${selectedYear}-${selectedMonth}-01`;
    const endDate = selectedMonth === 'all' ? `${selectedYear}-12-31` : `${selectedYear}-${selectedMonth}-31`;

    const filterByFonte = (list: any[]) => selectedFonte === 'all' ? list : list.filter(item => item.fonte === selectedFonte);

    // Cálculos Financeiros Retroativos para Saldo Anterior
    const prevReceitas = filterByFonte(baseReceitas.filter(r => r.data_credito < startDate));
    const prevDespesas = filterByFonte(baseDespesas.filter(d => d.data_pagamento < startDate));
    const prevRendimentos = baseMensais.filter(m => m.mes_ano < startDate.substring(0, 7));
    const saldoInicialProjetos = safeSum(baseProjects.map(p => p.saldo_ano_anterior || 0));

    const saldoAnterior = roundFinancial(
      saldoInicialProjetos + 
      safeSum(prevReceitas.map(r => r.valor)) + 
      safeSum(prevRendimentos.map(m => m.rendimentos_financeiros)) - 
      safeSum(prevDespesas.map(d => d.valor + d.devolucao_valor))
    );

    const repasses = filterByFonte(baseReceitas.filter(r => r.data_credito >= startDate && r.data_credito <= endDate));
    const totalRepasses = safeSum(repasses.map(r => r.valor));

    const rendimentos = baseMensais.filter(m => m.mes_ano >= startDate.substring(0, 7) && m.mes_ano <= endDate.substring(0, 7));
    const totalRendimentos = safeSum(rendimentos.map(m => m.rendimentos_financeiros));

    const totalRecursosPublicos = roundFinancial(saldoAnterior + totalRepasses + totalRendimentos);

    const despesasPeriodo = filterByFonte(baseDespesas.filter(d => d.data_pagamento >= startDate && d.data_pagamento <= endDate));
    
    const categorizedExpenses = tcespCategories.map(tCat => {
      const items = despesasPeriodo.filter(d => tCat.systemCats.includes(d.categoria as CategoriaDespesa));
      const valorTotal = safeSum(items.map(i => i.valor));
      return { label: tCat.label, valorPago: valorTotal };
    });

    const totalDespesasPagas = safeSum(categorizedExpenses.map(c => c.valorPago));
    const recursoPublicoNaoAplicado = roundFinancial(totalRecursosPublicos - totalDespesasPagas);
    const totalDevolvido = safeSum(despesasPeriodo.map(d => d.devolucao_valor));
    const saldoFinal = roundFinancial(recursoPublicoNaoAplicado - totalDevolvido);

    return { 
      saldoAnterior, 
      repasses, 
      totalRepasses, 
      totalRendimentos, 
      totalRecursosPublicos, 
      categorizedExpenses, 
      totalDespesasPagas, 
      recursoPublicoNaoAplicado, 
      totalDevolvido, 
      saldoFinal 
    };
  }, [currentOsc, scope, projectReceitas, oscReceitas, projectDespesas, oscDespesas, projectDadosMensais, oscDadosMensais, selectedYear, selectedMonth, selectedFonte, currentProject, oscProjects]);

  /**
   * NOVA FUNÇÃO: Imprimir Relatório Visual (HTML)
   */
  const handlePrintVisual = () => {
    if (!rp10Data || !currentOsc) {
      addToast('Dados insuficientes para gerar o relatório.', 'warning');
      return;
    }

    try {
      const html = generateRP10Html(
        rp10Data,
        systemSettings,
        currentOsc,
        currentProject,
        selectedYear,
        selectedFonte === 'all' ? 'Multi-Recurso' : selectedFonte
      );
      printRP10Html(html);
      addToast('Relatório visual aberto com sucesso.', 'success');
    } catch (e) {
      addToast('Falha ao renderizar relatório visual.', 'error');
    }
  };

  const handleExportDocx = async () => {
    if (!rp10Data || !currentOsc) {
      addToast('Dados insuficientes para gerar o relatório.', 'warning');
      return;
    }
    
    setIsExporting(true);
    try {
      const blob = await generateRP10Docx(
        rp10Data,
        systemSettings,
        currentOsc,
        currentProject,
        selectedYear,
        selectedFonte
      );
      const filename = `RP10_${currentOsc.razao_social.substring(0, 20)}_${selectedYear}.docx`;
      downloadRP10Docx(blob, filename);
      addToast('Relatório Word gerado com sucesso.', 'success');
    } catch (e: any) {
      addToast(`Erro na exportação: ${e.message}`, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  if (!currentOsc) return (
    <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400">
       <Building2 size={48} className="opacity-20 mb-4" />
       <h2 className="text-xl font-bold">Selecione uma OSC para gerar o RP-10</h2>
    </div>
  );

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
       {/* Filtros e Ações */}
       <div className="card p-6 border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg">
          <div className="flex flex-wrap items-end gap-4">
             <div className="flex-1 min-w-[200px] space-y-2">
                <label className="form-label">Escopo</label>
                <div className="flex gap-2 p-1 bg-slate-100 dark:bg-white/5 rounded-xl border dark:border-white/10">
                   <button onClick={() => setScope('global')} className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${scope === 'global' ? 'bg-white dark:bg-sky-600 shadow-sm text-sky-600 dark:text-white' : 'text-slate-500'}`}>GLOBAL</button>
                   <button onClick={() => currentProject ? setScope('project') : addToast('Selecione um termo no menu superior.', 'info')} className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${scope === 'project' ? 'bg-white dark:bg-sky-600 shadow-sm text-sky-600 dark:text-white' : 'text-slate-500'}`}>POR TERMO</button>
                </div>
             </div>
             
             <div className="w-24 space-y-2">
                <label className="form-label">Exercício</label>
                <input type="number" className="input-field py-2" value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} />
             </div>
             
             <div className="w-32 space-y-2">
                <label className="form-label">Fonte</label>
                <select className="input-field py-2" value={selectedFonte} onChange={e => setSelectedFonte(e.target.value)}>
                   <option value="all">Todas</option>
                   <option value={FonteReceita.MUNICIPAL}>Municipal</option>
                   <option value={FonteReceita.ESTADUAL}>Estadual</option>
                   <option value={FonteReceita.FEDERAL}>Federal</option>
                </select>
             </div>

             <div className="flex gap-2">
                <button 
                  onClick={handlePrintVisual} 
                  className="flex items-center justify-center gap-2 px-6 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-black font-black rounded-xl transition-all shadow-lg active:scale-95 group"
                >
                  <Eye size={18} className="group-hover:text-sky-500 transition-colors" /> Relatório Visual
                </button>
                
                <button 
                  onClick={handleExportDocx} 
                  disabled={isExporting} 
                  className="flex items-center justify-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all shadow-lg active:scale-95 disabled:opacity-50"
                >
                   {isExporting ? <Loader2 className="animate-spin" size={18} /> : <FileText size={18} />} 
                   DOCX
                </button>
             </div>
          </div>
       </div>

       {/* Preview na Tela (Mantido para conferência rápida) */}
       <div className="card border-2 border-slate-400 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
          <div className="p-8 border-b-2 border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-white/5 flex justify-between items-start">
             <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Preview de Conferência</h3>
                <h2 className="text-xl font-bold dark:text-white uppercase tracking-tight">Anexo RP-10 - TCESP</h2>
             </div>
             <div className="flex items-center gap-2 px-4 py-2 bg-sky-500/10 border border-sky-500/30 rounded-xl text-sky-600 dark:text-sky-400">
                <Sparkles size={16} />
                <span className="text-[10px] font-black uppercase">IA Auditoria Pronta</span>
             </div>
          </div>

          <table className="w-full text-left text-xs">
             <thead className="bg-slate-100 dark:bg-slate-800 font-black uppercase text-[9px]">
                <tr><th className="p-4 border-r dark:border-slate-700">Item de Despesa (Padrão AUDESP)</th><th className="p-4 text-right">Valor Pago (R$)</th></tr>
             </thead>
             <tbody className="divide-y-2 dark:divide-slate-800 font-bold">
                {rp10Data?.categorizedExpenses.map(c => (
                   <tr key={c.label} className={c.valorPago > 0 ? 'bg-sky-50/20' : ''}>
                      <td className="p-4 border-r dark:border-slate-700 text-slate-600 dark:text-slate-400">{c.label}</td>
                      <td className="p-4 text-right dark:text-white">{formatCurrency(c.valorPago)}</td>
                   </tr>
                ))}
             </tbody>
             <tfoot className="bg-slate-950 text-white font-black">
                <tr>
                   <td className="p-4 border-r border-slate-800 uppercase tracking-widest">Saldo Final Disponível (M)</td>
                   <td className="p-4 text-right text-sky-400 text-base">{formatCurrency(rp10Data?.saldoFinal)}</td>
                </tr>
             </tfoot>
          </table>
       </div>
    </div>
  );
};

export default AdvancedReports;
