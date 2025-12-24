import React, { useState, useMemo, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate, formatMonthYear } from '../utils/formatters';
import { normalizeCategory } from '../utils/csvHelper';
import { detectAnomaliesInList, calculateFinancialProjection } from '../hooks/useAnalytics';
import { FileText, Printer, FileDown, Calendar, Filter, X, Eye, BarChart3, TrendingUp, TrendingDown, PieChart, ArrowRight, Building2, Clock, Activity, BrainCircuit, ShieldAlert, CheckCircle2, AlertTriangle } from 'lucide-react';
import { FonteReceita, StatusGlosa } from '../types';

const AdvancedReports: React.FC = () => {
  const { 
    oscs, projects, 
    activeOscId, setActiveOscId, 
    activeProjectId, setActiveProjectId,
    currentOsc, currentProject, 
    projectReceitas, projectDespesas, projectDadosMensais 
  } = useAppContext();
  
  const { addToast } = useToast();
  const reportRef = useRef<HTMLDivElement>(null);

  const [reportModel, setReportModel] = useState<'rp10' | 'gerencial' | 'auditoria'>('gerencial');
  const [reportType, setReportType] = useState<'mensal' | 'anual' | 'completo'>('completo');
  const [selectedMonth, setSelectedMonth] = useState<string>(new Date().toISOString().slice(0, 7));
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedSource, setSelectedSource] = useState<string>('GLOBAL'); 
  const [showPreview, setShowPreview] = useState(false);
  const [inputRendimentos, setInputRendimentos] = useState<string>('');

  const reportData = useMemo(() => {
    if (!currentProject) return null;

    let startDate: string;
    let endDate: string;
    let periodLabel: string;

    if (reportType === 'mensal') {
      startDate = `${selectedMonth}-01`;
      const [y, m] = selectedMonth.split('-').map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      endDate = `${selectedMonth}-${lastDay}`;
      periodLabel = formatMonthYear(selectedMonth);
    } else if (reportType === 'anual') {
      startDate = `${selectedYear}-01-01`;
      endDate = `${selectedYear}-12-31`;
      periodLabel = `Exercício ${selectedYear}`;
    } else {
      startDate = '1900-01-01';
      endDate = '2100-12-31';
      const vigencia = `${currentProject.vigencia_inicio ? formatDate(currentProject.vigencia_inicio) : ''} a ${currentProject.vigencia_fim ? formatDate(currentProject.vigencia_fim) : ''}`;
      periodLabel = `Período Integral (${vigencia})`;
    }

    const isBeforeStart = (date: string) => date < startDate;
    const isInPeriod = (date: string) => date >= startDate && date <= endDate;
    const filterSource = (fonte: string) => selectedSource === 'GLOBAL' || fonte === selectedSource;

    // 1. Cálculos de Saldo Anterior (Retroativo)
    const prevReceitas = projectReceitas.filter(r => isBeforeStart(r.data_credito) && filterSource(r.fonte));
    const totalPrevReceitas = prevReceitas.reduce((acc, r) => acc + r.valor, 0);

    const prevDespesas = projectDespesas.filter(d => isBeforeStart(d.data_pagamento) && filterSource(d.fonte));
    const totalPrevDespesas = prevDespesas.reduce((acc, d) => acc + d.valor, 0);
    const totalPrevDevolucoes = prevDespesas.reduce((acc, d) => acc + d.devolucao_valor, 0);

    const prevRendimentos = projectDadosMensais
      .filter(m => m.mes_ano < startDate.slice(0,7))
      .reduce((acc, m) => acc + m.rendimentos_financeiros, 0);

    const saldoExercicioAnteriorCalculado = 
      (currentProject.saldo_ano_anterior || 0) + 
      totalPrevReceitas + 
      prevRendimentos - 
      totalPrevDespesas - 
      totalPrevDevolucoes;

    // 2. Movimentações do Período
    const periodoReceitas = projectReceitas
      .filter(r => isInPeriod(r.data_credito) && filterSource(r.fonte) && r.fonte !== FonteReceita.RECURSO_PROPRIO)
      .sort((a, b) => a.data_credito.localeCompare(b.data_credito));

    const totalRepasses = periodoReceitas.reduce((acc, r) => acc + r.valor, 0);

    let rendimentosPeriodo = 0;
    if (reportType === 'mensal' && inputRendimentos) {
        rendimentosPeriodo = parseFloat(inputRendimentos.replace(',', '.')) || 0;
    } else {
        rendimentosPeriodo = projectDadosMensais
        .filter(m => m.mes_ano >= startDate.slice(0,7) && m.mes_ano <= endDate.slice(0,7))
        .reduce((acc, m) => acc + m.rendimentos_financeiros, 0);
    }

    const periodoDespesas = projectDespesas
      .filter(d => isInPeriod(d.data_pagamento) && filterSource(d.fonte));

    const despesasEfetivasList = periodoDespesas.filter(d => d.status_glosa !== StatusGlosa.GLOSADA_COMPENSADA_RP);
    
    // Categorização
    const despesasPorCategoria: Record<string, number> = {};
    despesasEfetivasList.forEach(d => {
       const cat = normalizeCategory(d.categoria);
       despesasPorCategoria[cat] = (despesasPorCategoria[cat] || 0) + d.valor;
    });

    // Fornecedores
    const despesasPorFornecedor: Record<string, number> = {};
    despesasEfetivasList.forEach(d => {
        const credor = d.credor || 'Não informado';
        despesasPorFornecedor[credor] = (despesasPorFornecedor[credor] || 0) + d.valor;
    });
    const topFornecedores = Object.entries(despesasPorFornecedor)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([name, value]) => ({ name, value }));

    // 3. Montagem do Fluxo de Caixa (Grid Mensal)
    const monthsList: string[] = [];

    if (reportType === 'anual') {
        for (let i = 1; i <= 12; i++) {
            monthsList.push(`${selectedYear}-${String(i).padStart(2, '0')}`);
        }
    } else if (reportType === 'mensal') {
        monthsList.push(selectedMonth);
    } else {
        const dates = [
            ...periodoReceitas.map(r => r.data_credito),
            ...periodoDespesas.map(d => d.data_pagamento),
            ...projectDadosMensais.map(m => m.mes_ano + '-01')
        ].filter(Boolean).sort();

        if (dates.length > 0) {
            const firstDate = new Date(dates[0]);
            const lastDate = new Date(dates[dates.length - 1]);
            let current = new Date(firstDate.getFullYear(), firstDate.getMonth(), 1);
            const end = new Date(lastDate.getFullYear(), lastDate.getMonth(), 1);

            while (current <= end) {
                monthsList.push(current.toISOString().slice(0, 7));
                current.setMonth(current.getMonth() + 1);
            }
        } else {
            monthsList.push(new Date().toISOString().slice(0, 7));
        }
    }
    
    let currentRunningBalance = saldoExercicioAnteriorCalculado;
    const fluxoMensal: Record<string, { in: number, out: number }> = {}; 

    const tabelaFluxo = monthsList.map(m => {
        const rec = periodoReceitas.filter(r => r.data_credito.startsWith(m)).reduce((acc, r) => acc + r.valor, 0);
        const ren = projectDadosMensais.filter(d => d.mes_ano === m).reduce((acc, d) => acc + d.rendimentos_financeiros, 0);
        const desp = periodoDespesas.filter(d => d.data_pagamento.startsWith(m)).reduce((acc, d) => acc + d.valor, 0);
        const dev = periodoDespesas.filter(d => d.data_pagamento.startsWith(m)).reduce((acc, d) => acc + d.devolucao_valor, 0);
        
        const totalIn = rec + ren;
        const totalOut = desp + dev;
        const result = totalIn - totalOut;
        
        currentRunningBalance += result;
        fluxoMensal[m] = { in: totalIn, out: totalOut };

        return {
            mes: m,
            entradas: totalIn,
            saidas: totalOut,
            resultado: result,
            saldoAcumulado: currentRunningBalance
        };
    });

    // 4. Totais Finais
    const totalDespesasEfetivas = despesasEfetivasList.reduce((acc, d) => acc + d.valor, 0);
    const totalDevolucoesPeriodo = periodoDespesas.reduce((acc, d) => acc + d.devolucao_valor, 0);

    const totalDisponivel = saldoExercicioAnteriorCalculado + totalRepasses + rendimentosPeriodo;
    const saldoFinal = totalDisponivel - totalDespesasEfetivas - totalDevolucoesPeriodo;

    // 5. Inteligência e Auditoria
    const monthsActive = monthsList.length || 1;
    const averageBurnRate = totalDespesasEfetivas / monthsActive;
    const monthsRunway = averageBurnRate > 0 ? saldoFinal / averageBurnRate : 99;

    const anomalies = detectAnomaliesInList(periodoDespesas, currentProject.id, `Ajuste ${currentProject.numero_ajuste}`);
    const projection = calculateFinancialProjection(currentProject, periodoDespesas, saldoFinal);
    
    let auditScore = 100;
    const highSevCount = anomalies.filter(a => a.severity === 'high').length;
    const medSevCount = anomalies.filter(a => a.severity === 'medium').length;
    auditScore -= (highSevCount * 10) + (medSevCount * 3);
    if (projection?.status === 'critical') auditScore -= 15;
    if (saldoFinal < 0) auditScore -= 20;
    auditScore = Math.max(0, auditScore);

    // Mapeamento para Demonstrativo RP-10
    const rp10Statement = [
      ...periodoReceitas.map(r => ({ date: r.data_credito, type: 'receita', desc: r.descricao || 'Repasse', valor: r.valor, doc: r.numero_empenho, cat: 'Repasse' })),
      ...periodoDespesas.map(d => ({ date: d.data_pagamento, type: 'despesa', desc: d.credor, valor: d.valor, doc: d.numero_documento, cat: d.categoria })),
    ].sort((a, b) => a.date.localeCompare(b.date));

    // Glosas
    const saldoAnteriorGlosas = currentProject.saldo_glosas_ano_anterior || 0;
    const glosadasNoPeriodo = periodoDespesas.filter(d => d.status_glosa !== StatusGlosa.REGULAR);
    const totalGlosadoBruto = glosadasNoPeriodo.reduce((acc, d) => acc + d.glosa_valor, 0);
    const saldoGlosasPendente = (saldoAnteriorGlosas + totalGlosadoBruto); 

    return {
      periodLabel,
      startDate,
      endDate,
      saldoExercicioAnteriorCalculado,
      periodoReceitas,
      periodoDespesas,
      totalRepasses,
      rendimentosPeriodo,
      despesasPorCategoria,
      topFornecedores, 
      fluxoMensal,
      tabelaFluxo,
      totalDespesasEfetivas,
      totalDevolucoesPeriodo,
      totalDisponivel,
      saldoFinal,
      rp10Statement,
      saldoGlosasPendente,
      averageBurnRate,
      monthsRunway,
      monthsActive,
      anomalies,
      projection,
      auditScore
    };
  }, [currentProject, projectReceitas, projectDespesas, projectDadosMensais, reportType, selectedMonth, selectedYear, selectedSource, inputRendimentos]);

  const handlePrintPDF = () => {
    const content = reportRef.current?.innerHTML;
    if (!content) {
        addToast('Erro ao gerar relatório. Tente novamente.', 'error');
        return;
    }

    const printWindow = window.open('', '_blank', 'width=900,height=800');
    if (!printWindow) {
      addToast('Bloqueador de popups detectado. Permita popups para imprimir.', 'error');
      return;
    }

    const html = `
      <!DOCTYPE html>
      <html lang="pt-BR">
        <head>
          <meta charset="utf-8" />
          <title>Relatório - Nexos</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
          <style>
            @page { size: A4; margin: 10mm; }
            body { 
                font-family: 'Inter', sans-serif; 
                -webkit-print-color-adjust: exact; 
                print-color-adjust: exact; 
                padding: 20px;
                background: white;
            }
            .page-break { page-break-before: always; }
            .mgr-table { width: 100%; border-collapse: collapse; font-size: 10px; margin-bottom: 20px; }
            .mgr-table th { background: #f8fafc; color: #475569; padding: 8px 6px; text-align: left; border: 1px solid #cbd5e1; font-weight: bold; text-transform: uppercase; }
            .mgr-table td { padding: 6px; border: 1px solid #e2e8f0; color: #334155; }
            .score-circle { border-radius: 50%; width: 80px; height: 80px; display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: bold; border: 6px solid; }
            .badge { padding: 2px 8px; border-radius: 99px; font-size: 9px; font-weight: bold; text-transform: uppercase; }
          </style>
        </head>
        <body>
          ${content}
          <script>
            setTimeout(() => { window.print(); }, 800);
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  const handleExportWord = () => {
    if (!reportRef.current) return;
    const content = reportRef.current.innerHTML;
    const header = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>Relatório</title>
      <style>
        @page Section1 { size: 595.3pt 841.9pt; margin: 1.5cm; }
        div.Section1 { page: Section1; }
        body { font-family: 'Arial', sans-serif; font-size: 10pt; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 10px; }
        td, th { border: 1px solid #ccc; padding: 4px; }
      </style></head><body><div class="Section1">
    `;
    const footer = "</div></body></html>";
    const sourceBlob = new Blob(['\ufeff', header + content + footer], { type: 'application/msword' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(sourceBlob);
    link.download = `Relatorio_${reportModel}_${currentOsc?.razao_social}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('Documento gerado.', 'success');
  };

  const RP10Report = () => {
    const data = reportData as any;
    return (
    <div className="font-serif text-black text-[11px]">
      <style>{`
        .rp10-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
        .rp10-table th, .rp10-table td { border: 1px solid #000; padding: 4px 6px; }
        .rp10-table th { background-color: #f8fafc; font-weight: bold; text-transform: uppercase; text-align: left; }
        .rp10-header { border: 1px solid #000; padding: 12px; margin-bottom: 15px; text-align: center; }
        .rp10-section { background-color: #e2e8f0; font-weight: bold; padding: 5px; border: 1px solid #000; margin-top: 15px; text-transform: uppercase; }
        .rp10-right { text-align: right; }
        .rp10-bold { font-weight: bold; }
      `}</style>

      <div className="rp10-header">
         <div style={{fontSize: '14px', fontWeight: 'bold'}}>PREFEITURA DO MUNICÍPIO DE GARÇA</div>
         <div style={{fontSize: '11px'}}>Estado de São Paulo</div>
         <div style={{fontSize: '12px', fontWeight: 'bold', marginTop: '8px'}}>RP-10 - PRESTAÇÃO DE CONTAS {reportType === 'mensal' ? 'MENSAL' : 'ANUAL'}</div>
         <div style={{fontSize: '11px', marginTop: '4px'}}>Referência: {data?.periodLabel} | Fonte: {selectedSource}</div>
      </div>

      <div className="rp10-section">1. Dados de Identificação</div>
      <table className="rp10-table">
         <tbody>
           <tr><td width="20%" className="rp10-bold">Órgão Concessor:</td><td width="80%">Prefeitura Municipal de Garça</td></tr>
           <tr><td className="rp10-bold">Nº do Ajuste:</td><td>{currentProject?.numero_ajuste} ({currentProject?.tipo_concessao})</td></tr>
           <tr><td className="rp10-bold">OSC Parceira:</td><td>{currentOsc?.razao_social}</td></tr>
           <tr><td className="rp10-bold">CNPJ:</td><td>{currentOsc?.cnpj}</td></tr>
         </tbody>
      </table>

      <div className="rp10-section">2. Demonstrativo dos Recursos Disponíveis</div>
      <table className="rp10-table">
        <thead>
          <tr><th style={{width: '90px'}}>Data</th><th style={{width: '100px'}}>Nº Empenho</th><th>Fonte</th><th className="rp10-right" style={{width: '100px'}}>Valor (R$)</th></tr>
        </thead>
        <tbody>
          {(!data?.periodoReceitas || data.periodoReceitas.length === 0) ? (
            <tr><td colSpan={4} className="text-center italic">Nenhum repasse registrado no período</td></tr>
          ) : (
            data.periodoReceitas.map((r: any) => (
              <tr key={r.id}><td>{formatDate(r.data_credito)}</td><td>{r.numero_empenho}</td><td>{r.fonte}</td><td className="rp10-right">{formatCurrency(r.valor)}</td></tr>
            ))
          )}
          <tr style={{backgroundColor: '#f8fafc', fontWeight: 'bold'}}>
             <td colSpan={3} className="rp10-right">TOTAL REPASSES:</td>
             <td className="rp10-right">{formatCurrency(data?.totalRepasses || 0)}</td>
           </tr>
        </tbody>
      </table>

      <div className="rp10-section">3. Totalizações Financeiras</div>
      <table className="rp10-table">
        <tbody>
          <tr><td>3.1 Saldo do exercício anterior (Calculado)</td><td className="rp10-right">{formatCurrency(data?.saldoExercicioAnteriorCalculado || 0)}</td></tr>
          <tr><td>3.2 Repasses públicos recebidos no período</td><td className="rp10-right">{formatCurrency(data?.totalRepasses || 0)}</td></tr>
          <tr><td>3.3 Rendimentos com aplicações financeiras</td><td className="rp10-right">{formatCurrency(data?.rendimentosPeriodo || 0)}</td></tr>
          <tr style={{backgroundColor: '#f1f5f9', fontWeight: 'bold'}}><td>3.4 TOTAL DE RECURSOS DISPONÍVEIS</td><td className="rp10-right">{formatCurrency(data?.totalDisponivel || 0)}</td></tr>
        </tbody>
      </table>

      <div className="rp10-section">4. Demonstrativo do Saldo</div>
      <table className="rp10-table">
         <tbody>
            <tr><td>4.1 Total de recursos disponíveis</td><td className="rp10-right">{formatCurrency(data?.totalDisponivel || 0)}</td></tr>
            <tr><td>4.2 Despesas Efetivas (Pagas com Repasse)</td><td className="rp10-right">({formatCurrency(data?.totalDespesasEfetivas || 0)})</td></tr>
            <tr><td>4.3 Devoluções de Recursos ao Erário (GRU)</td><td className="rp10-right">({formatCurrency(data?.totalDevolucoesPeriodo || 0)})</td></tr>
            <tr style={{backgroundColor: '#e2e8f0', fontWeight: 'bold'}}><td>4.4 VALOR DISPONÍVEL PARA O PERÍODO SEGUINTE</td><td className="rp10-right">{formatCurrency(data?.saldoFinal || 0)}</td></tr>
         </tbody>
      </table>

      <div style={{marginTop: '40px', borderTop: '1px solid #000', paddingTop: '10px', display: 'flex', justifyContent: 'space-between'}}>
         <div style={{textAlign: 'center', width: '45%'}}><br/><br/>_______________________________<br/><b>{currentOsc?.responsavel}</b><br/>Presidente OSC</div>
         <div style={{textAlign: 'center', width: '45%'}}><br/><br/>_______________________________<br/><b>{currentOsc?.responsavel_tecnico || 'Responsável Técnico'}</b><br/>Contador / Tesoureiro</div>
      </div>
    </div>
  );
  };

  const AiAuditReport = () => {
    const data = reportData as any;
    const score = data?.auditScore || 0;
    const scoreColor = score >= 80 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';
    const scoreLabel = score >= 80 ? 'CONFORME' : score >= 50 ? 'ATENÇÃO' : 'CRÍTICO';

    return (
      <div className="font-sans text-slate-800">
        <div style={{borderBottom: '2px solid #0f172a', paddingBottom: '20px', marginBottom: '30px'}}>
           <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <div>
                 <h1 style={{fontSize: '24px', fontWeight: 'bold', color: '#0f172a'}}>Relatório de Auditoria & Compliance</h1>
                 <p style={{fontSize: '12px', color: '#64748b'}}>Análise Preditiva e Identificação de Riscos</p>
              </div>
              <div style={{textAlign: 'right'}}>
                 <div style={{fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', color: '#94a3b8'}}>Período Analisado</div>
                 <div style={{fontSize: '14px', fontWeight: 'bold'}}>{data?.periodLabel}</div>
              </div>
           </div>
        </div>

        <div style={{display: 'flex', gap: '20px', marginBottom: '30px'}}>
           <div style={{flex: '0 0 150px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', borderRadius: '12px', padding: '20px', border: '1px solid #e2e8f0'}}>
              <div className="score-circle" style={{color: scoreColor, borderColor: scoreColor}}>
                 {score}
              </div>
              <div style={{marginTop: '10px', fontWeight: 'bold', fontSize: '12px', color: scoreColor}}>{scoreLabel}</div>
           </div>
           <div style={{flex: 1, padding: '15px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px'}}>
              <h3 style={{fontSize: '14px', fontWeight: 'bold', marginBottom: '10px', color: '#334155'}}>Resumo Executivo</h3>
              <p style={{fontSize: '12px', lineHeight: '1.6', color: '#475569'}}>
                 A auditoria automatizada processou <strong>{data?.periodoDespesas?.length || 0} lançamentos</strong>. 
                 Foram detectadas <strong>{data?.anomalies?.length || 0} anomalias</strong>. 
                 {data?.projection?.status === 'critical' 
                    ? ` O fôlego financeiro é CRÍTICO (${data?.monthsRunway.toFixed(1)} meses).` 
                    : ` A saúde financeira apresenta projeção estável.`}
              </p>
           </div>
        </div>

        <table className="mgr-table">
          <thead>
            <tr><th>Severidade</th><th>Tipo</th><th>Descrição</th></tr>
          </thead>
          <tbody>
            {data?.anomalies.map((a: any, i: number) => (
              <tr key={i}>
                <td><span className="badge">{a.severity}</span></td>
                <td>{a.type}</td>
                <td>{a.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const ManagerialReport = () => {
    const data = reportData as any;
    return (
    <div className="font-sans text-slate-800">
      <style>{`
        .mgr-header { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 15px; margin-bottom: 20px; }
        .mgr-table { width: 100%; border-collapse: collapse; font-size: 10px; }
        .mgr-table td { padding: 5px 6px; border-bottom: 1px solid #f1f5f9; }
      `}</style>

      <div className="mgr-header">
        <div>
          <div style={{fontSize: '24px', fontWeight: 'bold'}}>Relatório Gerencial Executivo</div>
          <div style={{fontSize: '12px'}}>{currentOsc?.razao_social} | Ajuste: {currentProject?.numero_ajuste}</div>
        </div>
      </div>

      <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '20px'}}>
        <div style={{border: '1px solid #eee', padding: '10px', textAlign: 'center'}}>
          <div style={{fontSize: '9px'}}>Saldo Inicial</div>
          <div style={{fontWeight: 'bold'}}>{formatCurrency(data?.saldoExercicioAnteriorCalculado || 0)}</div>
        </div>
        <div style={{border: '1px solid #eee', padding: '10px', textAlign: 'center'}}>
          <div style={{fontSize: '9px'}}>Entradas</div>
          <div style={{fontWeight: 'bold', color: 'green'}}>{formatCurrency(data?.totalRepasses + data?.rendimentosPeriodo)}</div>
        </div>
        <div style={{border: '1px solid #eee', padding: '10px', textAlign: 'center'}}>
          <div style={{fontSize: '9px'}}>Saídas</div>
          <div style={{fontWeight: 'bold', color: 'red'}}>{formatCurrency(data?.totalDespesasEfetivas + data?.totalDevolucoesPeriodo)}</div>
        </div>
        <div style={{border: '1px solid #3b82f6', background: '#eff6ff', padding: '10px', textAlign: 'center'}}>
          <div style={{fontSize: '9px'}}>Saldo Final</div>
          <div style={{fontWeight: 'bold'}}>{formatCurrency(data?.saldoFinal || 0)}</div>
        </div>
      </div>
    </div>
  );
  };

  if (!currentProject) {
    return (
      <div className="max-w-2xl mx-auto py-12 animate-fade-in">
         <div className="bg-white dark:bg-slate-900 p-10 rounded-3xl shadow-xl border border-slate-200 dark:border-white/5 text-center">
            <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-6 border border-slate-100 dark:border-white/5">
               <FileText size={40} />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Central de Relatórios</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
               <div>
                  <label className="form-label">1. Organização (OSC)</label>
                  <select 
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-white/20 rounded-xl px-4 py-3"
                    value={activeOscId || ''}
                    onChange={(e) => { setActiveOscId(e.target.value); setActiveProjectId(null); }}
                  >
                     <option value="">Selecione a OSC...</option>
                     {oscs.map(o => <option key={o.id} value={o.id}>{o.razao_social}</option>)}
                  </select>
               </div>
               <div>
                  <label className="form-label">2. Termo de Parceria</label>
                  <select 
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-white/20 rounded-xl px-4 py-3"
                    value={activeProjectId || ''}
                    onChange={(e) => setActiveProjectId(e.target.value)}
                    disabled={!activeOscId}
                  >
                     <option value="">Selecione o Ajuste...</option>
                     {projects.filter(p => p.osc_id === activeOscId).map(p => (
                        <option key={p.id} value={p.id}>Ajuste {p.numero_ajuste}</option>
                     ))}
                  </select>
               </div>
            </div>
         </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-white/5">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 dark:border-white/5 pb-6 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl">
               <FileText size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800 dark:text-white">Emissão de Relatórios</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2">
                 <Building2 size={12}/> {currentOsc?.razao_social} 
                 <ArrowRight size={12}/> Ajuste {currentProject.numero_ajuste}
              </p>
            </div>
          </div>
          <button onClick={() => setShowPreview(true)} className="btn-primary py-3 px-6">
             <Eye size={18} /> Visualizar Relatório
           </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-2">
            <label className="form-label">Modelo</label>
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <button onClick={() => setReportModel('rp10')} className={`flex-1 py-2 text-xs font-bold rounded-lg ${reportModel === 'rp10' ? 'bg-white shadow text-slate-800' : 'text-slate-500'}`}>RP-10</button>
              <button onClick={() => setReportModel('gerencial')} className={`flex-1 py-2 text-xs font-bold rounded-lg ${reportModel === 'gerencial' ? 'bg-white shadow text-indigo-600' : 'text-slate-500'}`}>Gerencial</button>
              <button onClick={() => setReportModel('auditoria')} className={`flex-1 py-2 text-xs font-bold rounded-lg ${reportModel === 'auditoria' ? 'bg-white shadow text-amber-600' : 'text-slate-500'}`}>Auditoria</button>
            </div>
          </div>
          <div className="space-y-2">
            <label className="form-label">Período</label>
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              {['mensal', 'anual', 'completo'].map((type) => (
                 <button key={type} onClick={() => setReportType(type as any)} className={`flex-1 py-2 text-xs font-bold rounded-lg capitalize ${reportType === type ? 'bg-white shadow text-slate-800' : 'text-slate-500'}`}>{type}</button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showPreview && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-0 md:p-6 bg-slate-900/80 backdrop-blur-sm">
           <div className="bg-slate-100 dark:bg-black/90 w-full max-w-6xl h-full md:h-[95vh] flex flex-col md:rounded-3xl shadow-2xl overflow-hidden relative border border-slate-200 dark:border-white/10">
              <div className="px-6 py-4 bg-white dark:bg-slate-900 border-b border-slate-200 flex justify-between items-center z-10">
                 <div className="flex items-center gap-3">
                    <h3 className="font-bold text-slate-800 dark:text-white leading-tight">Relatório</h3>
                 </div>
                 <div className="flex items-center gap-3">
                    <button onClick={handleExportWord} className="btn-secondary py-2 px-4">Word</button>
                    <button onClick={handlePrintPDF} className="btn-primary py-2 px-4">Imprimir PDF</button>
                    <button onClick={() => setShowPreview(false)} className="p-2 text-slate-400 hover:text-slate-600"><X size={24} /></button>
                 </div>
              </div>
              <div className="flex-1 overflow-auto p-4 md:p-12 flex justify-center">
                 <div className="bg-white shadow-2xl w-[210mm] min-h-[297mm] p-[15mm] text-slate-900">
                    {reportModel === 'rp10' ? <RP10Report /> : reportModel === 'auditoria' ? <AiAuditReport /> : <ManagerialReport />}
                 </div>
              </div>
           </div>
        </div>
      )}

      <div id="print-area" className="hidden" ref={reportRef}>
         {reportModel === 'rp10' ? <RP10Report /> : reportModel === 'auditoria' ? <AiAuditReport /> : <ManagerialReport />}
      </div>
    </div>
  );
};

export default AdvancedReports;