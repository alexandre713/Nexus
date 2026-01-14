
import React, { useMemo, useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { StatCard } from './StatCard';
import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Bar, PieChart, Pie, Cell } from 'recharts';
import { ArrowLeft, LayoutDashboard, TrendingUp, Wallet, TrendingDown, DollarSign, Calendar, Table as TableIcon, ArrowUpRight, ArrowDownRight, CalendarClock, AlertOctagon, Filter } from 'lucide-react';
import { formatCurrency, roundFinancial, safeSum, formatMonthYear } from '../../utils/formatters';
import { normalizeCategory } from '../../utils/csvHelper';
import { CHART_COLORS } from '../../constants';
import YearSelector from '../YearSelector';

const ProjectView: React.FC = () => {
  const { 
    currentOsc, currentProject, projectReceitas, projectDespesas, projectDadosMensais,
    setActiveProjectId
  } = useAppContext();

  const [activeYear, setActiveYear] = useState<number | 'all'>(new Date().getFullYear());

  const projectStats = useMemo(() => {
    if (!currentProject) return null;

    const saldoInicialBase = Number(currentProject.saldo_ano_anterior) || 0;

    // Gerar cronograma: Se 'all', buscar range dos dados. Se ano fixo, 1 a 12.
    const months: string[] = [];
    if (activeYear === 'all') {
      // Coleta todos os meses únicos que possuem dados
      const monthsSet = new Set<string>();
      projectReceitas.forEach(r => monthsSet.add(r.data_credito.substring(0, 7)));
      projectDespesas.forEach(d => monthsSet.add(d.data_pagamento.substring(0, 7)));
      projectDadosMensais.forEach(m => monthsSet.add(m.mes_ano));
      
      // Se não houver dados, mostra apenas o mês atual
      if (monthsSet.size === 0) {
        months.push(new Date().toISOString().substring(0, 7));
      } else {
        Array.from(monthsSet).sort().forEach(m => months.push(m));
      }
    } else {
      for (let i = 0; i < 12; i++) {
        const d = new Date(activeYear, i, 1);
        months.push(d.toISOString().substring(0, 7));
      }
    }

    // Cálculo do Saldo Anterior ao Período Selecionado
    let runningBalance = saldoInicialBase;
    
    if (activeYear !== 'all') {
      const startOfCurrentYear = `${activeYear}-01-01`;
      const pastReceitas = safeSum(projectReceitas.filter(r => r.data_credito && r.data_credito < startOfCurrentYear).map(r => r.valor));
      const pastDespesas = safeSum(projectDespesas.filter(d => d.data_pagamento && d.data_pagamento < startOfCurrentYear).map(d => d.valor));
      const pastDevolucoes = safeSum(projectDespesas.filter(d => d.data_pagamento && d.data_pagamento < startOfCurrentYear).map(d => d.devolucao_valor));
      const pastRendimentos = safeSum(projectDadosMensais.filter(m => m.mes_ano < `${activeYear}-01`).map(m => m.rendimentos_financeiros));
      
      runningBalance = roundFinancial(saldoInicialBase + pastReceitas + pastRendimentos - (pastDespesas + pastDevolucoes));
    }

    const monthlyPerformance = months.map(month => {
      const repasses = safeSum(projectReceitas.filter(r => r.data_credito && r.data_credito.startsWith(month)).map(r => r.valor));
      const rendimentos = safeSum(projectDadosMensais.filter(m => m.mes_ano === month).map(m => m.rendimentos_financeiros));
      const desp = safeSum(projectDespesas.filter(d => d.data_pagamento && d.data_pagamento.startsWith(month)).map(d => d.valor));
      const devol = safeSum(projectDespesas.filter(d => d.data_pagamento && d.data_pagamento.startsWith(month)).map(d => d.devolucao_valor));
      
      const totalEntradasMes = roundFinancial(repasses + rendimentos);
      const totalSaidasMes = roundFinancial(desp + devol);
      const saldoAberturaNoMes = runningBalance;
      runningBalance = roundFinancial(runningBalance + totalEntradasMes - totalSaidasMes);

      return { 
        name: month, 
        Entradas: totalEntradasMes,
        Despesas: totalSaidasMes,
        SaldoAnterior: saldoAberturaNoMes,
        SaldoFinal: runningBalance
      };
    });

    const catMap = new Map<string, number>();
    const filteredDespesas = activeYear === 'all' 
      ? projectDespesas 
      : projectDespesas.filter(d => d.data_pagamento.startsWith(String(activeYear)));

    filteredDespesas.forEach(d => {
      const cat = normalizeCategory(d.categoria);
      catMap.set(cat, roundFinancial((catMap.get(cat) || 0) + d.valor));
    });
    
    const categoryCharts = Array.from(catMap.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

    // Totais para os Cards superiores baseados no filtro de ano
    const filterFn = (dateStr: string) => activeYear === 'all' ? true : dateStr.startsWith(String(activeYear));
    const filterMonthFn = (monthStr: string) => activeYear === 'all' ? true : monthStr.startsWith(String(activeYear));

    const totalGrant = safeSum(projectReceitas.filter(r => filterFn(r.data_credito)).map(r => r.valor));
    const totalInterest = safeSum(projectDadosMensais.filter(m => filterMonthFn(m.mes_ano)).map(m => m.rendimentos_financeiros));
    const totalExp = safeSum(projectDespesas.filter(d => filterFn(d.data_pagamento)).map(d => d.valor));
    const totalReturns = safeSum(projectDespesas.filter(d => filterFn(d.data_pagamento)).map(d => d.devolucao_valor));
    
    // Saldo atual sempre reflete o total acumulado até o final do período selecionado
    const currentBalance = runningBalance;

    return { 
      totalRepasses: totalGrant, 
      totalRendimentos: totalInterest, 
      totalDespesas: totalExp,
      totalDevolucoes: totalReturns,
      saldoAtual: currentBalance, 
      monthlyPerformance, 
      categoryCharts 
    };
  }, [currentProject, projectReceitas, projectDespesas, projectDadosMensais, activeYear]);

  if (!currentProject || !currentOsc || !projectStats) return null;

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in pb-12">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div 
          onClick={() => setActiveProjectId(null)} 
          className="bg-white dark:bg-slate-900 border-2 border-slate-400 dark:border-slate-700 p-5 rounded-2xl cursor-pointer group transition-all flex flex-1 items-center justify-between"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-slate-950 text-white dark:bg-white dark:text-black rounded-xl"><LayoutDashboard size={20} /></div>
            <div>
              <p className="text-[10px] font-black text-slate-700 dark:text-slate-100 uppercase tracking-widest">Painel do Projeto</p>
              <p className="font-extrabold text-slate-950 dark:text-white text-lg">{currentOsc.razao_social}</p>
            </div>
          </div>
          <ArrowLeft size={20} className="text-slate-500 group-hover:text-sky-600 transition-colors" />
        </div>

        <YearSelector 
          selectedYear={activeYear} 
          onChange={setActiveYear} 
          className="w-full md:w-auto"
        />
      </div>

      {/* Cards de Destaque */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatCard title={`Repasses ${activeYear === 'all' ? '' : activeYear}`} value={projectStats.totalRepasses} icon={TrendingUp} color="emerald" />
        <StatCard title="Rendimentos" value={projectStats.totalRendimentos} icon={Wallet} color="blue" />
        <StatCard title="Despesas" value={projectStats.totalDespesas} icon={TrendingDown} color="red" />
        <StatCard title="Saldo Período" value={projectStats.saldoAtual} icon={DollarSign} color="sky" highlight />
        <StatCard title="Devoluções" value={projectStats.totalDevolucoes} icon={AlertOctagon} color="amber" subtext="Saídas Erário" />
      </div>

      {/* Tabela de Fluxo de Caixa Mensal */}
      <div className="card overflow-hidden border-2 border-slate-400 dark:border-slate-700 shadow-xl">
        <div className="p-6 border-b-2 border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 flex items-center justify-between">
           <h3 className="font-black text-slate-950 dark:text-white flex items-center gap-2">
             <TableIcon size={20} className="text-sky-500" /> FLUXO DE CAIXA MENSAL - {activeYear === 'all' ? 'HISTÓRICO COMPLETO' : `EXERCÍCIO ${activeYear}`}
           </h3>
           <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-slate-500">
              * Inclui Devoluções nas Saídas
           </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-200 dark:bg-slate-800 text-slate-950 dark:text-white font-black uppercase text-[10px]">
              <tr>
                <th className="px-6 py-4 border-r dark:border-slate-600">Mês Referência</th>
                <th className="px-6 py-4 text-right border-r dark:border-slate-600">Saldo Anterior</th>
                <th className="px-6 py-4 text-right border-r dark:border-slate-600">Entradas (+)</th>
                <th className="px-6 py-4 text-right border-r dark:border-slate-600">Saídas (-)</th>
                <th className="px-6 py-4 text-right bg-slate-300/30 dark:bg-black/30">Saldo Final</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 dark:divide-slate-700 font-mono font-bold">
              {projectStats.monthlyPerformance.map(m => (
                <tr key={m.name} className={`hover:bg-sky-50 dark:hover:bg-sky-900/10 transition-colors ${m.Entradas === 0 && m.Despesas === 0 ? 'bg-slate-50 dark:bg-slate-900/50' : 'bg-white dark:bg-slate-900'}`}>
                  <td className="px-6 py-4 text-slate-950 dark:text-white font-black border-r dark:border-slate-600">{formatMonthYear(m.name)}</td>
                  <td className="px-6 py-4 text-right text-slate-600 dark:text-slate-300 border-r dark:border-slate-600">{formatCurrency(m.SaldoAnterior)}</td>
                  <td className="px-6 py-4 text-right text-emerald-700 dark:text-emerald-400 font-black border-r dark:border-slate-600">{m.Entradas > 0 ? `+ ${formatCurrency(m.Entradas)}` : '-'}</td>
                  <td className="px-6 py-4 text-right text-red-700 dark:text-red-400 font-black border-r dark:border-slate-600">{m.Despesas > 0 ? `- ${formatCurrency(m.Despesas)}` : '-'}</td>
                  <td className={`px-6 py-4 text-right text-base bg-slate-100 dark:bg-white/5 font-black ${m.SaldoFinal >= 0 ? 'text-sky-700 dark:text-sky-400' : 'text-red-700 dark:text-red-400'}`}>
                    {formatCurrency(m.SaldoFinal)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-950 dark:bg-black text-white font-black">
               <tr>
                 <td className="px-6 py-5 uppercase text-[10px] tracking-widest">Resumo do Período</td>
                 <td className="px-6 py-5 text-right opacity-60 text-[9px]">Saldo Transição: {formatCurrency(projectStats.monthlyPerformance[0]?.SaldoAnterior)}</td>
                 <td className="px-6 py-5 text-right text-emerald-400">{formatCurrency(projectStats.totalRepasses + projectStats.totalRendimentos)}</td>
                 <td className="px-6 py-5 text-right text-rose-400">{formatCurrency(projectStats.totalDespesas + projectStats.totalDevolucoes)}</td>
                 <td className="px-6 py-5 text-right text-sky-400 bg-white/10 text-lg">{formatCurrency(projectStats.saldoAtual)}</td>
               </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ProjectView;
