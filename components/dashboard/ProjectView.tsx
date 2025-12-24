
import React, { useMemo } from 'react';
import { useAppContext } from '../../context/AppContext';
import { useAnalytics } from '../../hooks/useAnalytics';
import { StatCard } from './StatCard';
import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Bar, PieChart, Pie, Cell } from 'recharts';
import { ArrowLeft, LayoutDashboard, ShieldAlert, CheckCircle2, CalendarClock, TrendingUp, Wallet, TrendingDown, DollarSign, AlertCircle, ArrowRightLeft, FileText, BrainCircuit } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import { normalizeCategory } from '../../utils/csvHelper';
import { CHART_COLORS } from '../../constants';
import { Link } from 'react-router-dom';

const ProjectView: React.FC = () => {
  const { 
    currentOsc, currentProject, projectReceitas, projectDespesas, projectDadosMensais,
    setActiveProjectId
  } = useAppContext();

  // --- CALCULA SALDO ATUAL DO PROJETO ---
  const projectSaldoAtual = useMemo(() => {
    if (!currentProject) return 0;
    const totalRepasses = projectReceitas.reduce((acc, r) => acc + r.valor, 0);
    const totalRendimentos = projectDadosMensais.reduce((acc, m) => acc + m.rendimentos_financeiros, 0);
    const totalDespesas = projectDespesas.reduce((acc, d) => acc + d.valor, 0);
    const totalDevolucoes = projectDespesas.reduce((acc, d) => acc + d.devolucao_valor, 0);
    const saldoInicial = currentProject.saldo_ano_anterior || 0;
    return (saldoInicial + totalRepasses + totalRendimentos) - (totalDespesas + totalDevolucoes);
  }, [currentProject, projectReceitas, projectDespesas, projectDadosMensais]);

  const { projection, anomalies } = useAnalytics(currentProject, projectReceitas, projectDespesas, projectSaldoAtual);

  const projectStats = useMemo(() => {
    if (!currentProject) return null;

    const totalRepasses = projectReceitas.reduce((acc, r) => acc + r.valor, 0);
    const totalRendimentos = projectDadosMensais.reduce((acc, m) => acc + m.rendimentos_financeiros, 0);
    const totalDespesas = projectDespesas.reduce((acc, d) => acc + d.valor, 0);
    
    const glosasPendentes = projectDespesas
      .filter(d => d.status_glosa === 'Glosada - Pendente')
      .reduce((acc, d) => acc + d.glosa_valor, 0);

    const months = new Set<string>();
    projectReceitas.forEach(r => r.data_credito && months.add(r.data_credito.substring(0, 7)));
    projectDespesas.forEach(d => d.data_pagamento && months.add(d.data_pagamento.substring(0, 7)));
    projectDadosMensais.forEach(m => m.mes_ano && months.add(m.mes_ano));
    const sortedMonths = Array.from(months).sort();

    const monthlyCharts = sortedMonths.map(month => {
      const repasses = projectReceitas.filter(r => r.data_credito && r.data_credito.startsWith(month)).reduce((a, b) => a + b.valor, 0);
      const rendimentos = projectDadosMensais.filter(m => m.mes_ano === month).reduce((a, b) => a + b.rendimentos_financeiros, 0);
      const desp = projectDespesas.filter(d => d.data_pagamento && d.data_pagamento.startsWith(month)).reduce((a, b) => a + b.valor, 0);
      return { name: month, Repasses: repasses, Rendimentos: rendimentos, Despesas: desp };
    });

    const catMap = new Map<string, number>();
    projectDespesas.forEach(d => {
      const normalizedName = normalizeCategory(d.categoria);
      const current = catMap.get(normalizedName) || 0;
      catMap.set(normalizedName, current + d.valor);
    });
    const categoryCharts = Array.from(catMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    return { 
        totalRepasses, 
        totalRendimentos, 
        totalDespesas, 
        saldoAtual: projectSaldoAtual, 
        glosasPendentes,
        monthlyCharts,
        categoryCharts 
    };
  }, [currentProject, projectReceitas, projectDespesas, projectDadosMensais, projectSaldoAtual]);

  if (!currentProject || !currentOsc || !projectStats) return null;

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in pb-12">
      {/* Header */}
      <div onClick={() => setActiveProjectId(null)} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/5 p-4 rounded-xl cursor-pointer group transition-all flex items-center justify-between shadow-sm hover:shadow-md active:scale-[0.98]">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-400 group-hover:bg-sky-100 dark:group-hover:bg-sky-500/20 group-hover:text-sky-600 dark:group-hover:text-sky-400 rounded-lg transition-colors"><LayoutDashboard size={20} /></div>
          <div><p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Voltar para Visão Consolidada</p><p className="font-bold text-slate-800 dark:text-white text-sm md:text-base">{currentOsc.razao_social}</p></div>
        </div>
        <ArrowLeft size={18} className="text-slate-300 group-hover:text-sky-500 transition-colors" />
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-slate-800 dark:text-white">Termo: {currentProject.numero_ajuste}</h2>
          <p className="text-slate-500 text-sm line-clamp-1">{currentProject.objeto_parceria}</p>
        </div>
        <div className="flex gap-4 text-xs text-slate-400 bg-slate-50 dark:bg-white/5 px-3 py-2 rounded-lg self-start border border-slate-100 dark:border-white/5">
          <p><span className="font-bold">Órgão:</span> {currentProject.orgao_concessor}</p>
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-2">
        <Link to="/movimentacao" className="p-4 bg-sky-50 dark:bg-sky-900/10 text-sky-700 dark:text-sky-300 rounded-xl border border-sky-100 dark:border-sky-500/20 hover:bg-sky-100 dark:hover:bg-sky-500/20 transition-colors flex flex-col md:flex-row items-center md:items-start gap-2 md:gap-3 font-bold group shadow-sm hover:shadow">
            <div className="bg-white dark:bg-slate-900 p-2 rounded-lg shadow-sm group-hover:scale-110 transition-transform"><ArrowRightLeft size={20}/></div>
            <div className="text-center md:text-left">
              <span className="block">Lançamentos</span>
              <span className="text-[10px] font-normal opacity-70 hidden md:inline">Receitas e Despesas</span>
            </div>
        </Link>
        <Link to="/relatorios" className="p-4 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl border border-slate-100 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors flex flex-col md:flex-row items-center md:items-start gap-2 md:gap-3 font-bold group shadow-sm hover:shadow">
            <div className="bg-white dark:bg-slate-900 p-2 rounded-lg shadow-sm group-hover:scale-110 transition-transform"><FileText size={20}/></div>
            <div className="text-center md:text-left">
              <span className="block">Relatórios</span>
              <span className="text-[10px] font-normal opacity-70 hidden md:inline">Emitir RP-10</span>
            </div>
        </Link>
        <Link to="/auditoria-ia" className="col-span-2 md:col-span-1 p-4 bg-indigo-50 dark:bg-indigo-900/10 text-indigo-700 dark:text-indigo-300 rounded-xl border border-indigo-100 dark:border-indigo-500/20 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition-colors flex flex-col md:flex-row items-center md:items-start gap-2 md:gap-3 font-bold group shadow-sm hover:shadow">
            <div className="bg-white dark:bg-slate-900 p-2 rounded-lg shadow-sm group-hover:scale-110 transition-transform"><BrainCircuit size={20}/></div>
            <div className="text-center md:text-left">
              <span className="block">Auditoria IA</span>
              <span className="text-[10px] font-normal opacity-70 hidden md:inline">Verificar riscos</span>
            </div>
        </Link>
      </div>

      {/* SECTION: AI INSIGHTS */}
      {(projection || anomalies.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
           
           {/* 1. ANOMALY DETECTION */}
           <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-white/5 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/5 flex justify-between items-center">
                 <div className="flex items-center gap-2">
                    <ShieldAlert className="text-amber-600" size={20} />
                    <h3 className="font-bold text-slate-800 dark:text-white">Auditoria Automática</h3>
                 </div>
                 <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-bold">{anomalies.length} Alertas</span>
              </div>
              <div className="p-0 max-h-60 overflow-y-auto custom-scrollbar">
                {anomalies.length === 0 ? (
                   <div className="p-8 text-center text-slate-400 flex flex-col items-center">
                      <CheckCircle2 size={32} className="text-emerald-400 mb-2"/>
                      <p className="text-sm">Nenhuma anomalia detectada.</p>
                   </div>
                ) : (
                   <div className="divide-y divide-slate-50 dark:divide-white/5">
                      {anomalies.map((a, idx) => (
                         <div key={idx} className="p-4 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors flex gap-3">
                            <div className={`shrink-0 w-2 h-2 mt-2 rounded-full ${a.severity === 'high' ? 'bg-red-500' : 'bg-amber-400'}`}></div>
                            <div>
                               <p className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-0.5">{a.type}</p>
                               <p className="text-sm text-slate-600 dark:text-slate-400 leading-snug">{a.message}</p>
                            </div>
                         </div>
                      ))}
                   </div>
                )}
              </div>
           </div>

           {/* 2. FINANCIAL RUNWAY */}
           {projection && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-white/5 shadow-sm overflow-hidden p-6 relative">
                 <div className="flex items-start justify-between mb-6">
                    <div className="flex items-center gap-2">
                       <CalendarClock className="text-sky-600" size={24} />
                       <div>
                          <h3 className="font-bold text-slate-800 dark:text-white">Projeção de Caixa</h3>
                          <p className="text-xs text-slate-400">Baseado na média de gastos mensal</p>
                       </div>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-bold border ${
                       projection.status === 'critical' ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-500/20' :
                       projection.status === 'warning' ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-500/20' :
                       'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20'
                    }`}>
                       {projection.status === 'critical' ? 'CRÍTICO' : projection.status === 'warning' ? 'ATENÇÃO' : 'SAUDÁVEL'}
                    </div>
                 </div>

                 <div className="grid grid-cols-2 gap-8">
                    <div>
                       <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1">Burn Rate (Média)</p>
                       <p className="text-xl font-bold text-slate-800 dark:text-white">{formatCurrency(projection.averageBurnRate)} <span className="text-xs text-slate-400 font-normal">/mês</span></p>
                    </div>
                    <div>
                       <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1">Runway (Fôlego)</p>
                       <p className="text-xl font-bold text-slate-800 dark:text-white">{projection.monthsRunway.toFixed(1)} <span className="text-xs text-slate-400 font-normal">meses</span></p>
                    </div>
                 </div>

                 <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/5">
                    <div className="flex justify-between items-end">
                       <p className="text-xs text-slate-500 dark:text-slate-400">Saldo projetado ao fim da vigência:</p>
                       <p className={`font-bold ${projection.projectedBalanceEnd < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                          {formatCurrency(projection.projectedBalanceEnd)}
                       </p>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-white/10 h-1.5 rounded-full mt-2 overflow-hidden">
                       <div 
                          className={`h-full rounded-full ${projection.projectedBalanceEnd < 0 ? 'bg-red-400' : 'bg-emerald-400'}`} 
                          style={{width: `${Math.min(100, Math.max(0, (projectStats.saldoAtual / (projection.averageBurnRate * 12)) * 100))}%`}}
                       ></div>
                    </div>
                 </div>
              </div>
           )}
        </div>
      )}

      <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-4 -mx-4 px-4 md:grid md:grid-cols-5 md:gap-4 md:pb-0 md:mx-0 md:px-0 no-scrollbar">
        <StatCard title="Repasses Públicos" value={projectStats.totalRepasses} icon={TrendingUp} color="emerald" subtext="Total Recebido"/>
        <StatCard title="Rendimentos" value={projectStats.totalRendimentos} icon={Wallet} color="blue" subtext="Aplicações"/>
        <StatCard title="Despesas Totais" value={projectStats.totalDespesas} icon={TrendingDown} color="red" />
        <StatCard title="Saldo Atual" value={projectStats.saldoAtual} icon={DollarSign} color="sky" highlight />
        <StatCard title="Glosas Pendentes" value={projectStats.glosasPendentes} icon={AlertCircle} color="amber" alert={(projectStats.glosasPendentes || 0) > 0}/>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
        <div className="card h-[420px]">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">Fluxo Financeiro <span className="text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-white/10 px-2 py-0.5 rounded-full uppercase">Mensal</span></h3>
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={projectStats.monthlyCharts} barSize={24}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.1} />
              <XAxis dataKey="name" fontSize={12} stroke="#94a3b8" tickLine={false} axisLine={false} dy={10} />
              <YAxis fontSize={12} stroke="#94a3b8" tickLine={false} axisLine={false} tickFormatter={(v) => `R$${v/1000}k`} />
              <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', backgroundColor: 'rgba(255, 255, 255, 0.95)' }} cursor={{fill: 'rgba(255,255,255,0.05)'}}/>
              <Legend iconType="circle" wrapperStyle={{paddingTop: '20px'}} />
              <Bar dataKey="Repasses" stackId="a" fill="#10b981" name="Repasses" radius={[0, 0, 4, 4]} />
              <Bar dataKey="Rendimentos" stackId="a" fill="#3b82f6" name="Rendimentos" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Despesas" fill="#ef4444" name="Despesas" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        
        {/* UPDATED DONUT CHART */}
        <div className="card h-[420px] flex flex-col">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2 flex items-center gap-2">Despesas por Categoria</h3>
          <p className="text-xs text-slate-400 mb-4">Distribuição acumulada de gastos</p>
          <div className="flex-1 flex flex-col items-center justify-center relative">
            {projectStats.categoryCharts.length > 0 ? (
              <>
                <div className="w-full h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie 
                        data={projectStats.categoryCharts} 
                        cx="50%" 
                        cy="50%" 
                        innerRadius={60} 
                        outerRadius={80} 
                        paddingAngle={2} 
                        dataKey="value" 
                        stroke="none"
                      >
                        {projectStats.categoryCharts.map((entry, index) => <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', backgroundColor: 'rgba(255, 255, 255, 0.95)' }} />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Centered Total */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none pb-[80px]"> 
                        <div className="text-center">
                            <span className="text-[10px] text-slate-400 uppercase font-bold block">Total</span>
                            <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{formatCurrency(projectStats.totalDespesas)}</span>
                        </div>
                  </div>
                </div>

                {/* Custom External Legend */}
                <div className="w-full mt-2 overflow-y-auto custom-scrollbar flex-1 px-2 pb-2">
                     <div className="grid grid-cols-1 gap-2">
                        {projectStats.categoryCharts.map((entry, index) => (
                           <div key={index} className="flex items-center justify-between text-xs p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                              <div className="flex items-center gap-2">
                                 <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}></div>
                                 <span className="text-slate-600 dark:text-slate-300 font-medium truncate max-w-[140px]" title={entry.name}>{entry.name}</span>
                              </div>
                              <span className="font-bold text-slate-800 dark:text-white">{formatCurrency(entry.value)}</span>
                           </div>
                        ))}
                     </div>
                </div>
              </>
            ) : <div className="flex flex-col items-center text-slate-400"><PieChart className="opacity-20" size={32} /><p className="text-sm">Sem despesas registradas</p></div>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectView;
