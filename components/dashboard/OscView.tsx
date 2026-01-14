import React, { useMemo } from 'react';
import { useAppContext } from '../../context/AppContext';
import { StatCard } from './StatCard';
import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Bar, PieChart, Pie, Cell } from 'recharts';
import { ArrowLeft, Building2, TrendingUp, Wallet, TrendingDown, DollarSign, AlertCircle } from 'lucide-react';
import { formatCurrency, roundFinancial, safeSum } from '../../utils/formatters';
import { CHART_COLORS } from '../../constants';

const OscView: React.FC = () => {
  const { 
    currentOsc, oscProjects, oscReceitas, oscDespesas, oscDadosMensais,
    setActiveOscId, setActiveProjectId
  } = useAppContext();

  const stats = useMemo(() => {
    if (!currentOsc) return null;
    
    const totalRepasses = safeSum(oscReceitas.map(r => r.valor));
    const totalDespesas = safeSum(oscDespesas.map(d => d.valor));
    const totalRendimentos = safeSum(oscDadosMensais.map(m => m.rendimentos_financeiros));
    const saldoInicial = safeSum(oscProjects.map(p => p.saldo_ano_anterior));
    
    // Saldo Global Blindado: Despesas de glosa/devolução não afetam o saldo contábil principal
    const saldoGeral = roundFinancial(
      (saldoInicial + totalRepasses + totalRendimentos) - totalDespesas
    );

    const glosasPendentes = safeSum(
      oscDespesas
        .filter(d => d.status_glosa === 'Glosada - Pendente')
        .map(d => d.glosa_valor)
    );

    return {
      totalRepasses,
      totalDespesas,
      saldoGeral,
      glosasPendentes
    };
  }, [currentOsc, oscReceitas, oscDespesas, oscDadosMensais, oscProjects]);

  if (!currentOsc || !stats) return null;

  return (
    <div className="space-y-8 animate-fade-in pb-12">
        <button onClick={() => setActiveOscId(null)} className="flex items-center gap-2 text-slate-500 hover:text-sky-600 font-bold text-sm">
           <ArrowLeft size={16} /> Voltar ao Município
        </button>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-white/5 flex flex-col md:flex-row justify-between items-start gap-4">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2 text-slate-800 dark:text-white"><Building2 className="text-sky-600" />{currentOsc.razao_social}</h2>
            <p className="text-slate-500 font-mono text-xs">{currentOsc.cnpj}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <StatCard title="Repasses Totais" value={stats.totalRepasses} icon={TrendingUp} color="emerald" />
          <StatCard title="Despesas Totais" value={stats.totalDespesas} icon={TrendingDown} color="red" />
          <StatCard title="Saldo Consolidado" value={stats.saldoGeral} icon={DollarSign} color="sky" highlight />
          <StatCard title="Glosas Ativas" value={stats.glosasPendentes} icon={AlertCircle} color="amber" alert={stats.glosasPendentes > 0}/>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {oscProjects.map(p => (
            <div key={p.id} onClick={() => setActiveProjectId(p.id)} className="card p-6 cursor-pointer hover:border-sky-500 dark:bg-slate-900">
               <span className="text-[10px] font-bold uppercase bg-slate-100 dark:bg-white/5 text-slate-500 px-2 py-1 rounded">{p.tipo_concessao}</span>
               <h4 className="text-lg font-bold mt-4 text-slate-800 dark:text-white">Ajuste {p.numero_ajuste}</h4>
               <p className="text-sm text-slate-500 line-clamp-2 mt-2">{p.objeto_parceria}</p>
            </div>
          ))}
        </div>
    </div>
  );
};

export default OscView;