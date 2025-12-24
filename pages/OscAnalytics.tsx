
import React, { useMemo, useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { 
  ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  BarChart, PieChart, Pie, Cell
} from 'recharts';
import { Building2, TrendingUp, TrendingDown, AlertTriangle, Wallet, Activity, Calendar, FilterX, FolderOpen, LayoutDashboard, Clock, Calculator, X, ChevronRight, Table } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import { CHART_COLORS } from '../constants';
import { normalizeCategory } from '../utils/csvHelper';
import { calculateFinancialProjection } from '../hooks/useAnalytics';

const safeSum = (values: (number | undefined | null)[]) => {
  const sum = values.reduce((acc, val) => acc + (val || 0), 0);
  return Math.round(sum * 100) / 100;
};

const OscAnalytics: React.FC = () => {
  const { currentOsc, projects, receitas, despesas, dadosMensais } = useAppContext();
  
  const availableYears = useMemo(() => {
    const years = new Set<string>();
    const currentId = currentOsc?.id;
    
    if (currentId) {
      receitas.filter(r => r.osc_id === currentId && r.data_credito).forEach(r => years.add(r.data_credito.substring(0, 4)));
      despesas.filter(d => d.osc_id === currentId && d.data_pagamento).forEach(d => years.add(d.data_pagamento.substring(0, 4)));
      dadosMensais.filter(m => m.osc_id === currentId && m.mes_ano).forEach(m => years.add(m.mes_ano.substring(0, 4)));
    }
    
    if (years.size === 0) years.add(new Date().getFullYear().toString());
    return Array.from(years).sort().reverse();
  }, [currentOsc, receitas, despesas, dadosMensais]);

  const [yearFilter, setYearFilter] = useState<string>(availableYears[0]);
  const [projectFilter, setProjectFilter] = useState<string>('all');

  useEffect(() => {
    if (availableYears.length > 0 && !availableYears.includes(yearFilter)) {
      setYearFilter(availableYears[0]);
    }
  }, [availableYears, yearFilter]);

  const oscData = useMemo(() => {
    if (!currentOsc) return null;

    const startOfYear = `${yearFilter}-01-01`;
    const endOfYear = `${yearFilter}-12-31`;

    let oscProjectsAll = projects.filter(p => p.osc_id === currentOsc.id);
    let oscReceitasAll = receitas.filter(r => r.osc_id === currentOsc.id);
    let oscDespesasAll = despesas.filter(d => d.osc_id === currentOsc.id);
    let oscRendimentosAll = dadosMensais.filter(m => m.osc_id === currentOsc.id);

    let activeProjects = oscProjectsAll;
    let activeReceitas = oscReceitasAll;
    let activeDespesas = oscDespesasAll;
    let activeRendimentos = oscRendimentosAll;

    if (projectFilter !== 'all') {
      activeProjects = oscProjectsAll.filter(p => p.id === projectFilter);
      activeReceitas = oscReceitasAll.filter(r => r.project_id === projectFilter);
      activeDespesas = oscDespesasAll.filter(d => d.project_id === projectFilter);
      activeRendimentos = oscRendimentosAll.filter(m => m.project_id === projectFilter);
    }

    const saldoInicialDeclarado = safeSum(activeProjects.map(p => p.saldo_ano_anterior || 0));
    
    const receitasAntigas = activeReceitas.filter(r => r.data_credito && r.data_credito < startOfYear);
    const rendimentosAntigos = activeRendimentos.filter(m => m.mes_ano && m.mes_ano < startOfYear.substring(0, 7));
    const despesasAntigas = activeDespesas.filter(d => d.data_pagamento && d.data_pagamento < startOfYear);

    const valorRecAntigas = safeSum(receitasAntigas.map(r => r.valor));
    const valorRenAntigos = safeSum(rendimentosAntigos.map(m => m.rendimentos_financeiros));
    const valorDespAntigas = safeSum(despesasAntigas.map(d => d.valor));
    const valorDevAntigas = safeSum(despesasAntigas.map(d => d.devolucao_valor));

    const resultadoAcumuladoAnterior = safeSum([valorRecAntigas, valorRenAntigos, -valorDespAntigas, -valorDevAntigas]);
    const saldoAberturaAno = safeSum([saldoInicialDeclarado, resultadoAcumuladoAnterior]);

    const receitasAno = activeReceitas.filter(r => r.data_credito && r.data_credito >= startOfYear && r.data_credito <= endOfYear);
    const despesasAno = activeDespesas.filter(d => d.data_pagamento && d.data_pagamento >= startOfYear && d.data_pagamento <= endOfYear);
    const rendimentosAno = activeRendimentos.filter(m => m.mes_ano && m.mes_ano.startsWith(yearFilter));

    const totalRepassesAno = safeSum(receitasAno.map(r => r.valor));
    const totalRendimentosAno = safeSum(rendimentosAno.map(m => m.rendimentos_financeiros));
    const totalEntradasAno = safeSum([totalRepassesAno, totalRendimentosAno]);

    const totalDespesasAno = safeSum(despesasAno.map(d => d.valor));
    const totalDevolucoesAno = safeSum(despesasAno.map(d => d.devolucao_valor));
    const totalSaidasAno = safeSum([totalDespesasAno, totalDevolucoesAno]);
    const totalGlosasAno = safeSum(despesasAno.filter(d => d.status_glosa !== 'Regular').map(d => d.glosa_valor));
    const saldoFinalCalculado = safeSum([saldoAberturaAno, totalEntradasAno, -totalSaidasAno]);
    const taxaGlosa = totalDespesasAno > 0 ? (totalGlosasAno / totalDespesasAno) * 100 : 0;

    const evolutionData = [];
    let saldoRunning = saldoAberturaAno;

    for (let i = 1; i <= 12; i++) {
      const monthKey = `${yearFilter}-${String(i).padStart(2, '0')}`;
      const recMes = safeSum(receitasAno.filter(r => r.data_credito && r.data_credito.substring(0, 7) === monthKey).map(r => r.valor));
      const renMes = safeSum(rendimentosAno.filter(m => m.mes_ano === monthKey).map(m => m.rendimentos_financeiros));
      const despMes = safeSum(despesasAno.filter(d => d.data_pagamento && d.data_pagamento.substring(0, 7) === monthKey).map(d => d.valor));
      const devMes = safeSum(despesasAno.filter(d => d.data_pagamento && d.data_pagamento.substring(0, 7) === monthKey).map(d => d.devolucao_valor));
      const entradasMes = safeSum([recMes, renMes]);
      const saidasMes = safeSum([despMes, devMes]);
      saldoRunning = safeSum([saldoRunning, entradasMes, -saidasMes]);
      evolutionData.push({
        name: monthKey,
        shortName: new Date(monthKey + '-02').toLocaleString('pt-BR', { month: 'short' }).toUpperCase(),
        Entradas: entradasMes,
        Saidas: saidasMes,
        Saldo: saldoRunning
      });
    }

    const termsBreakdown = oscProjectsAll.map(p => {
        const pRecAll = oscReceitasAll.filter(r => r.project_id === p.id);
        const pDespAll = oscDespesasAll.filter(d => d.project_id === p.id);
        const pRenAll = oscRendimentosAll.filter(m => m.project_id === p.id);
        const saldoIni = p.saldo_ano_anterior || 0;
        const totalEnt = safeSum([...pRecAll.map(r => r.valor), ...pRenAll.map(m => m.rendimentos_financeiros)]);
        const totalSai = safeSum([...pDespAll.map(d => d.valor), ...pDespAll.map(d => d.devolucao_valor)]);
        const currentBalance = safeSum([saldoIni, totalEnt, -totalSai]);
        const pRecYear = pRecAll.filter(r => r.data_credito && r.data_credito >= startOfYear && r.data_credito <= endOfYear);
        const pDespYear = pDespAll.filter(d => d.data_pagamento && d.data_pagamento >= startOfYear && d.data_pagamento <= endOfYear);
        return { 
          ...p, 
          currentBalance, 
          yearIncome: safeSum(pRecYear.map(r => r.valor)), 
          yearExpense: safeSum(pDespYear.map(d => d.valor)), 
          projection: calculateFinancialProjection(p, pDespAll, currentBalance) 
        };
    }).sort((a,b) => b.yearExpense - a.yearExpense);

    const catMap = new Map<string, number>();
    despesasAno.forEach(d => {
      const cat = normalizeCategory(d.categoria);
      catMap.set(cat, safeSum([(catMap.get(cat) || 0), d.valor]));
    });
    
    const categoryData = Array.from(catMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    return {
      saldoAberturaAno,
      totalRepassesAno,
      totalRendimentosAno,
      totalEntradasAno,
      totalDespesasAno,
      totalDevolucoesAno,
      totalSaidasAno,
      totalGlosasAno,
      saldoFinalCalculado,
      taxaGlosa,
      evolutionData,
      categoryData,
      termsBreakdown,
      hasData: totalEntradasAno > 0 || totalSaidasAno > 0 || saldoAberturaAno > 0,
      oscProjectsFull: oscProjectsAll
    };

  }, [currentOsc, projects, receitas, despesas, dadosMensais, yearFilter, projectFilter]);

  if (!currentOsc) return <div className="p-12 text-center text-slate-400">Selecione uma OSC para analisar.</div>;
  if (!oscData) return null;

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-white/5 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2 text-slate-800 dark:text-white"><Activity className="text-sky-600" />Análise Estratégica: {currentOsc.razao_social}</h2>
        </div>
        <div className="flex gap-3">
          <select className="input-field py-2 text-xs" value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)}>
             <option value="all">Todos os Termos</option>
             {oscData.oscProjectsFull.map(p => <option key={p.id} value={p.id}>Ajuste {p.numero_ajuste}</option>)}
          </select>
          <select className="input-field py-2 text-xs" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
             {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="card p-5">
           <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Entradas ({yearFilter})</p>
           <p className="text-2xl font-bold text-emerald-600">{formatCurrency(oscData.totalEntradasAno)}</p>
        </div>
        <div className="card p-5">
           <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Saídas ({yearFilter})</p>
           <p className="text-2xl font-bold text-red-500">{formatCurrency(oscData.totalSaidasAno)}</p>
        </div>
        <div className="card p-5 bg-slate-900 dark:bg-slate-800 text-white">
           <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Saldo Final</p>
           <p className="text-2xl font-bold">{formatCurrency(oscData.saldoFinalCalculado)}</p>
        </div>
        <div className="card p-5">
           <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Taxa de Glosa</p>
           <p className="text-2xl font-bold text-amber-600">{oscData.taxaGlosa.toFixed(1)}%</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 card p-6 min-h-[400px]">
           <h3 className="font-bold mb-6 text-slate-800 dark:text-white">Evolução do Saldo vs Fluxo Mensal</h3>
           <ResponsiveContainer width="100%" height={300}>
             <ComposedChart data={oscData.evolutionData}>
               <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" opacity={0.1} />
               <XAxis dataKey="shortName" fontSize={10} stroke="#94a3b8" />
               <YAxis yAxisId="left" fontSize={10} stroke="#94a3b8" tickFormatter={(v) => `R$${v/1000}k`} />
               <YAxis yAxisId="right" orientation="right" fontSize={10} stroke="#94a3b8" tickFormatter={(v) => `R$${v/1000}k`} />
               <Tooltip 
                 formatter={(v: number) => formatCurrency(v)} 
                 contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
               />
               <Bar yAxisId="left" dataKey="Entradas" fill="#10b981" radius={[2,2,0,0]} />
               <Bar yAxisId="left" dataKey="Saidas" fill="#ef4444" radius={[2,2,0,0]} />
               <Line yAxisId="right" type="monotone" dataKey="Saldo" stroke="#3b82f6" strokeWidth={3} dot={{r:4, fill: '#3b82f6'}} />
             </ComposedChart>
           </ResponsiveContainer>
        </div>
        <div className="card p-6">
           <h3 className="font-bold mb-6 text-slate-800 dark:text-white">Categorias de Despesa</h3>
           <ResponsiveContainer width="100%" height={250}>
             <PieChart>
               <Pie data={oscData.categoryData} innerRadius={60} outerRadius={80} dataKey="value">
                 {oscData.categoryData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
               </Pie>
               <Tooltip 
                formatter={(v: number) => formatCurrency(v)}
                contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
               />
             </PieChart>
           </ResponsiveContainer>
           <div className="mt-4 space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
              {oscData.categoryData.slice(0, 5).map((cat, i) => (
                <div key={i} className="flex justify-between items-center text-[10px]">
                   <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}></div>
                      <span className="text-slate-500 font-medium truncate max-w-[120px]">{cat.name}</span>
                   </div>
                   <span className="font-bold text-slate-700 dark:text-slate-200">{formatCurrency(cat.value)}</span>
                </div>
              ))}
           </div>
        </div>
      </div>

      <div className="card overflow-hidden">
         <div className="p-5 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/5 flex justify-between items-center">
            <h3 className="font-bold text-slate-800 dark:text-white">Detalhamento por Termo ({yearFilter})</h3>
            <div className="p-2 bg-sky-50 dark:bg-sky-900/20 text-sky-600 rounded-lg">
               <FolderOpen size={18} />
            </div>
         </div>
         <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
               <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="px-6 py-4">Nº Ajuste</th>
                    <th className="px-6 py-4">Tipo</th>
                    <th className="px-6 py-4 text-right">Repasses</th>
                    <th className="px-6 py-4 text-right">Executado</th>
                    <th className="px-6 py-4 text-right">Saldo Atual</th>
                    <th className="px-6 py-4 text-center">Status</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {oscData.termsBreakdown.map(term => (
                    <tr key={term.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                       <td className="px-6 py-4 font-bold text-slate-700 dark:text-slate-200">{term.numero_ajuste}</td>
                       <td className="px-6 py-4 text-xs text-slate-500">{term.tipo_concessao}</td>
                       <td className="px-6 py-4 text-right text-emerald-600 font-medium">{formatCurrency(term.yearIncome)}</td>
                       <td className="px-6 py-4 text-right text-red-500 font-medium">{formatCurrency(term.yearExpense)}</td>
                       <td className="px-6 py-4 text-right font-bold text-slate-800 dark:text-white">{formatCurrency(term.currentBalance)}</td>
                       <td className="px-6 py-4 text-center">
                          <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                            term.projection?.status === 'critical' ? 'bg-red-50 text-red-600 border-red-100' :
                            term.projection?.status === 'warning' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                            'bg-emerald-50 text-emerald-600 border-emerald-100'
                          }`}>
                            {term.projection?.status || 'Estável'}
                          </span>
                       </td>
                    </tr>
                  ))}
               </tbody>
            </table>
         </div>
      </div>
    </div>
  );
};

export default OscAnalytics;
