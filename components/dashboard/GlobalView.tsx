
import React, { useMemo } from 'react';
import { useAppContext } from '../../context/AppContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Landmark, Users, Activity, Building2, TrendingUp, TrendingDown, AlertCircle, ChevronRight } from 'lucide-react';
import { formatCurrency, roundFinancial, safeSum } from '../../utils/formatters';

const GlobalView: React.FC = () => {
  const context = useAppContext();
  const { 
    projects, oscs, receitas, despesas, dadosMensais,
    setActiveOscId 
  } = context;

  const globalStats = useMemo(() => {
    const totalRepasses = safeSum(receitas.map(r => r.valor));
    const totalDespesas = safeSum(despesas.map(d => d.valor));
    const totalRendimentos = safeSum(dadosMensais.map(m => m.rendimentos_financeiros));
    const totalSaldosIniciais = safeSum(projects.map(p => p.saldo_ano_anterior));

    const saldoGeral = roundFinancial((totalSaldosIniciais + totalRepasses + totalRendimentos) - totalDespesas);

    const glosasPendentes = safeSum(
      despesas
        .filter(d => d.status_glosa === 'Glosada - Pendente')
        .map(d => d.glosa_valor)
    );

    const monthlyData: Record<string, { Repasses: number, Despesas: number }> = {};
    const last12Months: string[] = [];
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = d.toISOString().substring(0, 7);
      last12Months.push(monthKey);
      monthlyData[monthKey] = { Repasses: 0, Despesas: 0 };
    }

    receitas.forEach(r => {
      const m = String(r.data_credito || '').substring(0, 7);
      if (monthlyData[m]) monthlyData[m].Repasses = roundFinancial(monthlyData[m].Repasses + (Number(r.valor) || 0));
    });

    despesas.forEach(d => {
      const m = String(d.data_pagamento || '').substring(0, 7);
      if (monthlyData[m]) monthlyData[m].Despesas = roundFinancial(monthlyData[m].Despesas + (Number(d.valor) || 0));
    });

    const monthlyCharts = last12Months.map(name => ({
      name,
      Repasses: monthlyData[name].Repasses,
      Despesas: monthlyData[name].Despesas
    }));

    const oscsSummary = oscs.map(osc => {
      const oProjects = projects.filter(p => p.osc_id === osc.id);
      const oReceitas = receitas.filter(r => r.osc_id === osc.id);
      const oDespesas = despesas.filter(d => d.osc_id === osc.id);
      const oRendimentos = dadosMensais.filter(m => m.osc_id === osc.id);

      const rec = safeSum(oReceitas.map(r => r.valor));
      const desp = safeSum(oDespesas.map(d => d.valor));
      const rend = safeSum(oRendimentos.map(m => m.rendimentos_financeiros));
      const ini = safeSum(oProjects.map(p => p.saldo_ano_anterior));
      const saldo = roundFinancial((ini + rec + rend) - desp);

      return {
        ...osc,
        totalRecebido: rec,
        saldoAtual: saldo,
        termosAtivos: oProjects.length
      };
    }).sort((a, b) => b.saldoAtual - a.saldoAtual);

    return {
      totalOscs: oscs.length,
      totalProjetos: projects.length,
      totalRepasses,
      totalDespesas,
      saldoGeral,
      glosasPendentes,
      monthlyCharts,
      oscsSummary
    };
  }, [oscs, projects, receitas, despesas, dadosMensais]);

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in pb-12">
      <div className="bg-slate-900 text-white p-6 md:p-8 rounded-3xl shadow-xl relative overflow-hidden border border-slate-800">
         <div className="absolute top-0 right-0 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none"></div>
         <div className="relative z-10">
           <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
             <div className="flex items-center gap-3">
               <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md border border-white/10 shadow-inner">
                 <Landmark size={24} className="text-sky-400" />
               </div>
               <div>
                 <h2 className="text-xl md:text-2xl font-bold tracking-tight">Painel Consolidado</h2>
                 <p className="text-slate-400 text-sm">{globalStats.totalProjetos} parcerias ativas no município</p>
               </div>
             </div>
             <div className="bg-white/5 border border-white/10 rounded-2xl px-6 py-3 backdrop-blur-sm text-right">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Saldo Total Estimado</p>
                <p className="text-2xl md:text-3xl font-bold text-sky-400 tracking-tighter">{formatCurrency(globalStats.saldoGeral)}</p>
             </div>
           </div>
           
           <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-8 border-t border-white/10">
              <div>
                 <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">OSCs</p>
                 <div className="flex items-center gap-2 font-bold"><Users size={18} className="text-sky-500" /><span>{globalStats.totalOscs}</span></div>
              </div>
              <div>
                 <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">Total Repassado</p>
                 <div className="flex items-center gap-2 font-bold text-emerald-500"><TrendingUp size={18} /><span>{formatCurrency(globalStats.totalRepasses)}</span></div>
              </div>
              <div>
                 <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">Total Executado</p>
                 <div className="flex items-center gap-2 font-bold text-rose-500"><TrendingDown size={18} /><span>{formatCurrency(globalStats.totalDespesas)}</span></div>
              </div>
              <div>
                 <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">Glosas Ativas</p>
                 <div className="flex items-center gap-2 font-bold text-amber-500"><AlertCircle size={18} /><span>{formatCurrency(globalStats.glosasPendentes)}</span></div>
              </div>
           </div>
         </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 card p-6 md:p-8 dark:bg-slate-900">
           <div className="mb-8">
              <h3 className="text-lg font-bold dark:text-white flex items-center gap-2"><Activity className="text-sky-500" size={20} /> Fluxo Financeiro Mensal</h3>
           </div>
           <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                 <AreaChart data={globalStats.monthlyCharts}>
                   <defs>
                     <linearGradient id="colorRep" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/></linearGradient>
                     <linearGradient id="colorDes" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#ef4444" stopOpacity={0.15}/><stop offset="95%" stopColor="#ef4444" stopOpacity={0}/></linearGradient>
                   </defs>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" opacity={0.1} />
                   <XAxis dataKey="name" fontSize={10} stroke="#94a3b8" tickLine={false} axisLine={false} tickFormatter={(v) => v ? v.split('-').reverse().join('/') : ''} />
                   <YAxis fontSize={10} stroke="#94a3b8" tickLine={false} axisLine={false} tickFormatter={(v) => `R$ ${v/1000}k`} />
                   <Tooltip formatter={(value: number) => formatCurrency(value)} />
                   <Area type="monotone" dataKey="Repasses" stroke="#10b981" fill="url(#colorRep)" strokeWidth={3} />
                   <Area type="monotone" dataKey="Despesas" stroke="#ef4444" fill="url(#colorDes)" strokeWidth={3} />
                 </AreaChart>
              </ResponsiveContainer>
           </div>
        </div>

        <div className="card dark:bg-slate-900 overflow-hidden flex flex-col h-full">
           <div className="p-5 border-b dark:border-white/5 bg-slate-50 dark:bg-white/5">
              <h3 className="font-bold text-sm dark:text-white flex items-center gap-2"><Building2 size={16} className="text-sky-500" /> Resumo por OSC</h3>
           </div>
           <div className="flex-1 overflow-y-auto custom-scrollbar">
              {globalStats.oscsSummary.map(osc => (
                <div 
                  key={osc.id} 
                  onClick={() => setActiveOscId(osc.id)}
                  className="p-4 border-b dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer transition-colors group"
                >
                   <div className="flex justify-between items-center mb-1">
                      <p className="font-bold text-xs dark:text-white group-hover:text-sky-500 transition-colors truncate max-w-[180px]">{osc.razao_social}</p>
                      <ChevronRight size={14} className="text-slate-300 group-hover:text-sky-500" />
                   </div>
                   <div className="flex justify-between items-end">
                      <p className="text-[10px] text-slate-400">{osc.termosAtivos} termos ativos</p>
                      <p className={`text-xs font-bold ${osc.saldoAtual < 0 ? 'text-red-500' : 'text-slate-700 dark:text-slate-300'}`}>{formatCurrency(osc.saldoAtual)}</p>
                   </div>
                </div>
              ))}
           </div>
        </div>
      </div>
    </div>
  );
};

export default GlobalView;
