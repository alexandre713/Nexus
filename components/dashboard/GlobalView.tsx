
import React, { useMemo } from 'react';
import { useAppContext } from '../../context/AppContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Landmark, Users, Activity, FileText, Building2 } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

const GlobalView: React.FC = () => {
  const { 
    projects, oscs, receitas, despesas, dadosMensais,
    setActiveOscId
  } = useAppContext();

  const globalStats = useMemo(() => {
    // Cálculo único sobre receitas
    let totalRepasses = 0;
    const receitasPerMonth: Record<string, number> = {};
    
    receitas.forEach(r => {
      totalRepasses += r.valor;
      if (!r.data_credito) return;
      const month = r.data_credito.substring(0, 7);
      receitasPerMonth[month] = (receitasPerMonth[month] || 0) + r.valor;
    });

    // Cálculo único sobre despesas
    let totalDespesas = 0;
    let totalDevolucoes = 0;
    let glosasPendentes = 0;
    const despesasPerMonth: Record<string, number> = {};
    
    despesas.forEach(d => {
      totalDespesas += d.valor;
      totalDevolucoes += d.devolucao_valor;
      if (d.status_glosa === 'Glosada - Pendente') {
        glosasPendentes += d.glosa_valor;
      }
      if (!d.data_pagamento) return;
      const month = d.data_pagamento.substring(0, 7);
      despesasPerMonth[month] = (despesasPerMonth[month] || 0) + d.valor;
    });

    // Cálculo único sobre rendimentos
    const totalRendimentos = dadosMensais.reduce((acc, m) => acc + m.rendimentos_financeiros, 0);

    // Cálculo único sobre projetos
    const totalSaldosIniciais = projects.reduce((acc, p) => acc + (p.saldo_ano_anterior || 0), 0);

    const saldoGeral = (totalSaldosIniciais + totalRepasses + totalRendimentos) - (totalDespesas + totalDevolucoes);

    // Monta gráfico mensal
    const allMonths = new Set([...Object.keys(receitasPerMonth), ...Object.keys(despesasPerMonth)]);
    const monthlyCharts = Array.from(allMonths)
      .sort()
      .map(month => ({
        name: month,
        Repasses: receitasPerMonth[month] || 0,
        Despesas: despesasPerMonth[month] || 0
      }));

    // Pré-indexa dados por OSC para evitar filter repetidos
    const projectsByOsc = new Map<string, typeof projects>();
    const receitasByOsc = new Map<string, typeof receitas>();
    const despesasByOsc = new Map<string, typeof despesas>();
    const rendimentosByOsc = new Map<string, typeof dadosMensais>();

    oscs.forEach(osc => {
      projectsByOsc.set(osc.id, []);
      receitasByOsc.set(osc.id, []);
      despesasByOsc.set(osc.id, []);
      rendimentosByOsc.set(osc.id, []);
    });

    projects.forEach(p => projectsByOsc.get(p.osc_id)?.push(p));
    receitas.forEach(r => receitasByOsc.get(r.osc_id)?.push(r));
    despesas.forEach(d => despesasByOsc.get(d.osc_id)?.push(d));
    dadosMensais.forEach(m => rendimentosByOsc.get(m.osc_id)?.push(m));

    const oscsSummary = oscs.map(osc => {
      const thisOscProjects = projectsByOsc.get(osc.id) || [];
      const thisOscReceitas = receitasByOsc.get(osc.id) || [];
      const thisOscDespesas = despesasByOsc.get(osc.id) || [];
      const thisOscRendimentos = rendimentosByOsc.get(osc.id) || [];

      const oscRec = thisOscReceitas.reduce((a, b) => a + b.valor, 0);
      const oscDesp = thisOscDespesas.reduce((a, b) => a + b.valor, 0);
      const oscDevol = thisOscDespesas.reduce((a, b) => a + b.devolucao_valor, 0);
      const oscRend = thisOscRendimentos.reduce((a, b) => a + b.rendimentos_financeiros, 0);
      const oscSaldosIni = thisOscProjects.reduce((a, b) => a + (b.saldo_ano_anterior || 0), 0);
      
      const oscSaldo = (oscSaldosIni + oscRec + oscRend) - (oscDesp + oscDevol);

      return {
        ...osc,
        totalRecebido: oscRec,
        totalRendimentos: oscRend,
        totalGasto: oscDesp,
        saldoAtual: oscSaldo,
        termosAtivos: thisOscProjects.length
      };
    });

    return {
      totalOscs: oscs.length,
      totalProjetos: projects.length,
      totalRepasses,
      saldoGeral,
      glosasPendentes,
      monthlyCharts,
      oscsSummary
    };
  }, [oscs, projects, receitas, despesas, dadosMensais]);

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in pb-12">
      <div className="bg-slate-900 text-white p-6 md:p-8 rounded-2xl shadow-lg relative overflow-hidden">
         <div className="absolute top-0 right-0 w-64 h-64 bg-slate-800 rounded-full blur-3xl -mr-16 -mt-16 opacity-50"></div>
         <div className="relative z-10">
           <div className="flex items-center gap-3 mb-2">
             <div className="p-2 bg-white/10 rounded-lg backdrop-blur-sm">
               <Landmark size={20} className="text-sky-300" />
             </div>
             <h2 className="text-xl md:text-2xl font-bold">Visão Geral do Município</h2>
           </div>
           <p className="text-slate-300 text-sm md:text-base max-w-xl">
             Monitoramento consolidado de todas as parcerias, repasses e prestações de contas.
           </p>
           <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 mt-8 pb-2 -mx-6 px-6 md:grid md:grid-cols-4 md:mx-0 md:px-0 md:pb-0 hide-scrollbar border-t border-white/10 pt-6">
              <div className="snap-center shrink-0 min-w-[140px]">
                 <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Total de OSCs</p>
                 <p className="text-3xl font-bold text-white flex items-center gap-2"><Users size={20} className="text-sky-400" />{globalStats.totalOscs}</p>
              </div>
              <div className="snap-center shrink-0 min-w-[140px]">
                 <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Termos Firmados</p>
                 <p className="text-3xl font-bold text-white flex items-center gap-2"><FileText size={20} className="text-emerald-400" />{globalStats.totalProjetos}</p>
              </div>
              <div className="snap-center shrink-0 min-w-[140px]">
                 <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Total Repassado</p>
                 <p className="text-2xl font-bold text-white tracking-tight">{formatCurrency(globalStats.totalRepasses)}</p>
              </div>
              <div className="snap-center shrink-0 min-w-[140px]">
                 <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Saldo em Contas</p>
                 <p className="text-2xl font-bold text-sky-300 tracking-tight">{formatCurrency(globalStats.saldoGeral)}</p>
              </div>
           </div>
         </div>
      </div>
      
      <div className="bg-white p-5 md:p-6 rounded-2xl border border-slate-100 shadow-sm min-h-[350px]">
         <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2"><Activity className="text-sky-600" size={20} /> Movimentação Consolidada</h3>
         <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={globalStats.monthlyCharts}>
              <defs>
                <linearGradient id="colorRepasses" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorDespesas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" fontSize={11} stroke="#94a3b8" tickLine={false} axisLine={false} tickFormatter={(v) => v ? v.split('-')[1] : ''} />
              <YAxis fontSize={11} stroke="#94a3b8" tickLine={false} axisLine={false} tickFormatter={(v) => `R$${v/1000}k`} />
              <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }} />
              <Legend verticalAlign="top" height={36}/>
              <Area type="monotone" dataKey="Repasses" stroke="#0ea5e9" fillOpacity={1} fill="url(#colorRepasses)" strokeWidth={2} />
              <Area type="monotone" dataKey="Despesas" stroke="#ef4444" fillOpacity={1} fill="url(#colorDespesas)" strokeWidth={2} />
            </AreaChart>
         </ResponsiveContainer>
      </div>

      <div>
         <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 px-1"><Building2 className="text-slate-500" size={20} /> Organizações Parceiras</h3>
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {globalStats.oscsSummary.map(osc => (
              <div key={osc.id} onClick={() => setActiveOscId(osc.id)} className="bg-white p-5 rounded-xl border border-slate-200 active:scale-[0.98] md:hover:border-sky-400 md:hover:shadow-md transition-all cursor-pointer group relative overflow-hidden">
                 <div className="absolute top-0 left-0 w-1 h-full bg-slate-200 group-hover:bg-sky-500 transition-colors"></div>
                 <div className="flex items-start justify-between mb-3">
                   <h4 className="font-bold text-slate-800 line-clamp-1 text-sm md:text-base" title={osc.razao_social}>{osc.razao_social}</h4>
                   <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-1 rounded-full whitespace-nowrap">{osc.termosAtivos} Termos</span>
                 </div>
                 <div className="space-y-2 mt-4">
                   <div className="flex justify-between text-xs">
                     <span className="text-slate-400">Total Recebido</span>
                     <span className="font-semibold text-emerald-600">{formatCurrency(osc.totalRecebido)}</span>
                   </div>
                   <div className="flex justify-between text-xs">
                     <span className="text-slate-400">Total Executado</span>
                     <span className="font-semibold text-red-500">{formatCurrency(osc.totalGasto)}</span>
                   </div>
                   <div className="pt-2 border-t border-slate-50 flex justify-between text-sm font-bold">
                     <span className="text-slate-600">Saldo Atual</span>
                     <span className="text-sky-600">{formatCurrency(osc.saldoAtual)}</span>
                   </div>
                 </div>
              </div>
            ))}
            {globalStats.oscsSummary.length === 0 && <div className="col-span-full py-12 flex flex-col items-center justify-center text-slate-400 bg-white border border-dashed border-slate-200 rounded-xl"><Building2 size={32} className="opacity-20 mb-2" /><p>Nenhuma OSC cadastrada.</p></div>}
         </div>
      </div>
    </div>
  );
};

export default GlobalView;
