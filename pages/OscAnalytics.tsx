
import React, { useMemo, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { 
  ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { Building2, TrendingUp, TrendingDown, AlertTriangle, Wallet, Activity, Calculator, ArrowRight, Table, ShieldCheck, HeartPulse } from 'lucide-react';
import { formatCurrency, safeSum, roundFinancial, formatMonthYear } from '../utils/formatters';
import { CHART_COLORS } from '../constants';
import { normalizeCategory } from '../utils/csvHelper';
import { calculateFinancialProjection } from '../hooks/useAnalytics';

const OscAnalytics: React.FC = () => {
  const { currentOsc, projects, receitas, despesas, dadosMensais } = useAppContext();
  
  const availableYears = useMemo(() => {
    const years = new Set<string>();
    if (currentOsc) {
      receitas.filter(r => r.osc_id === currentOsc.id).forEach(r => years.add(r.data_credito.substring(0, 4)));
      despesas.filter(d => d.osc_id === currentOsc.id).forEach(d => years.add(d.data_pagamento.substring(0, 4)));
    }
    if (years.size === 0) years.add(new Date().getFullYear().toString());
    return Array.from(years).sort().reverse();
  }, [currentOsc, receitas, despesas]);

  const [yearFilter, setYearFilter] = useState<string>(availableYears[0]);
  const [projectFilter, setProjectFilter] = useState<string>('all');

  const oscData = useMemo(() => {
    if (!currentOsc) return null;

    const startOfYear = `${yearFilter}-01-01`;
    const endOfYear = `${yearFilter}-12-31`;
    
    let activeProjects = projects.filter(p => p.osc_id === currentOsc.id);
    if (projectFilter !== 'all') activeProjects = activeProjects.filter(p => p.id === projectFilter);

    const activeRec = receitas.filter(r => r.osc_id === currentOsc.id && (projectFilter === 'all' || r.project_id === projectFilter));
    const activeDesp = despesas.filter(d => d.osc_id === currentOsc.id && (projectFilter === 'all' || d.project_id === projectFilter));
    const activeRend = dadosMensais.filter(m => m.osc_id === currentOsc.id && (projectFilter === 'all' || m.project_id === projectFilter));

    // Cálculos de Ano
    const repassesAno = safeSum(activeRec.filter(r => r.data_credito >= startOfYear && r.data_credito <= endOfYear).map(r => r.valor));
    const gastosAno = safeSum(activeDesp.filter(d => d.data_pagamento >= startOfYear && d.data_pagamento <= endOfYear).map(d => d.valor));
    const rendimentosAno = safeSum(activeRend.filter(m => m.mes_ano >= `${yearFilter}-01` && m.mes_ano <= `${yearFilter}-12`).map(m => m.rendimentos_financeiros));

    // Composição de Gastos
    const catMap = new Map<string, number>();
    activeDesp.filter(d => d.data_pagamento >= startOfYear && d.data_pagamento <= endOfYear).forEach(d => {
      const cat = normalizeCategory(d.categoria);
      catMap.set(cat, roundFinancial((catMap.get(cat) || 0) + d.valor));
    });
    const categoryData = Array.from(catMap.entries()).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value);

    // Evolução Mensal
    const evolutionData = [];
    for(let i=1; i<=12; i++) {
        const mKey = `${yearFilter}-${String(i).padStart(2, '0')}`;
        const recM = safeSum(activeRec.filter(r => r.data_credito.startsWith(mKey)).map(r => r.valor));
        const rendM = safeSum(activeRend.filter(m => m.mes_ano === mKey).map(m => m.rendimentos_financeiros));
        const despM = safeSum(activeDesp.filter(d => d.data_pagamento.startsWith(mKey)).map(d => d.valor));
        evolutionData.push({ name: formatMonthYear(mKey), Entradas: recM + rendM, Saidas: despM });
    }

    return { 
        totalEntradas: repassesAno + rendimentosAno, 
        totalSaidas: gastosAno, 
        categoryData, 
        evolutionData,
        projectCount: activeProjects.length
    };
  }, [currentOsc, projects, receitas, despesas, dadosMensais, yearFilter, projectFilter]);

  if (!currentOsc) return (
    <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400">
      <HeartPulse size={64} className="mb-4 opacity-20" />
      <h2 className="text-xl font-bold">Selecione uma OSC para análise estratégica</h2>
    </div>
  );

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
           <h2 className="text-3xl font-black text-slate-800 dark:text-white uppercase tracking-tight flex items-center gap-3">
             <Activity className="text-sky-500" /> Painel de Inteligência
           </h2>
           <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mt-1">{currentOsc.razao_social}</p>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
           <select className="input-field py-2 text-xs" value={projectFilter} onChange={e => setProjectFilter(e.target.value)}>
              <option value="all">Todos os Termos</option>
              {projects.filter(p => p.osc_id === currentOsc.id).map(p => <option key={p.id} value={p.id}>Ajuste {p.numero_ajuste}</option>)}
           </select>
           <select className="input-field py-2 text-xs" value={yearFilter} onChange={e => setYearFilter(e.target.value)}>
              {availableYears.map(y => <option key={y} value={y}>Exercício {y}</option>)}
           </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="card p-6 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-100">
            <p className="text-[10px] font-black text-emerald-600 uppercase mb-2">Entradas no Ano</p>
            <p className="text-2xl font-black dark:text-white">{formatCurrency(oscData?.totalEntradas || 0)}</p>
            <TrendingUp className="text-emerald-500 mt-4" size={24} />
         </div>
         <div className="card p-6 bg-rose-50 dark:bg-rose-500/10 border-rose-100">
            <p className="text-[10px] font-black text-rose-600 uppercase mb-2">Saídas no Ano</p>
            <p className="text-2xl font-black dark:text-white">{formatCurrency(oscData?.totalSaidas || 0)}</p>
            <TrendingDown className="text-rose-500 mt-4" size={24} />
         </div>
         <div className="card p-6 bg-slate-900 text-white border-slate-800">
            <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Saúde Financeira</p>
            <p className="text-2xl font-black">{(oscData?.totalEntradas || 0) > (oscData?.totalSaidas || 0) ? 'SUPERAVITÁRIO' : 'DÉFICIT ANO'}</p>
            <ShieldCheck className="text-sky-400 mt-4" size={24} />
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
         <div className="card p-8 dark:bg-slate-900">
            <h3 className="font-black text-xs uppercase text-slate-400 mb-8 flex items-center gap-2"><Calculator size={14} /> Evolução Mensal (Entradas vs Saídas)</h3>
            <div className="h-[300px]">
               <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={oscData?.evolutionData}>
                     <defs>
                        <linearGradient id="colorEnt" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/></linearGradient>
                        <linearGradient id="colorSai" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#ef4444" stopOpacity={0.1}/><stop offset="95%" stopColor="#ef4444" stopOpacity={0}/></linearGradient>
                     </defs>
                     <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ccc" opacity={0.1} />
                     <XAxis dataKey="name" fontSize={10} axisLine={false} tickLine={false} />
                     <YAxis fontSize={10} axisLine={false} tickLine={false} tickFormatter={v => `R$ ${v/1000}k`} />
                     <Tooltip />
                     <Area type="monotone" dataKey="Entradas" stroke="#10b981" fill="url(#colorEnt)" strokeWidth={3} />
                     <Area type="monotone" dataKey="Saidas" stroke="#ef4444" fill="url(#colorSai)" strokeWidth={3} />
                  </AreaChart>
               </ResponsiveContainer>
            </div>
         </div>

         <div className="card p-8 dark:bg-slate-900">
            <h3 className="font-black text-xs uppercase text-slate-400 mb-8 flex items-center gap-2"><Table size={14} /> Distribuição de Gastos</h3>
            <div className="h-[300px]">
               <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                     <Pie data={oscData?.categoryData} innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                        {oscData?.categoryData.map((_, index) => <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}
                     </Pie>
                     <Tooltip />
                     <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: '10px', paddingTop: '20px' }} />
                  </PieChart>
               </ResponsiveContainer>
            </div>
         </div>
      </div>
    </div>
  );
};

export default OscAnalytics;
