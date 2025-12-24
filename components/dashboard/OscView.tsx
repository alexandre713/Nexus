import React, { useMemo } from 'react';
import { useAppContext } from '../../context/AppContext';
import { StatCard } from './StatCard';
import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Bar, PieChart, Pie, Cell } from 'recharts';
import { ArrowLeft, Building2, TrendingUp, Wallet, TrendingDown, DollarSign, AlertCircle } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import { CHART_COLORS } from '../../constants';

const OscView: React.FC = () => {
  const { 
    currentOsc, oscProjects, oscReceitas, oscDespesas, oscDadosMensais,
    setActiveOscId, setActiveProjectId
  } = useAppContext();

  const stats = useMemo(() => {
    if (!currentOsc) return null;
    const totalRepasses = oscReceitas.reduce((a, b) => a + b.valor, 0);
    const totalDespesas = oscDespesas.reduce((a, b) => a + b.valor, 0);
    const totalRendimentos = oscDadosMensais.reduce((a, b) => a + b.rendimentos_financeiros, 0);
    const saldoInicial = oscProjects.reduce((a, b) => a + b.saldo_ano_anterior, 0);
    return {
      totalRepasses,
      totalDespesas,
      saldoGeral: (saldoInicial + totalRepasses + totalRendimentos) - totalDespesas,
      glosasPendentes: oscDespesas.filter(d => d.status_glosa === 'Glosada - Pendente').reduce((a, b) => a + b.glosa_valor, 0)
    };
  }, [currentOsc, oscReceitas, oscDespesas, oscDadosMensais, oscProjects]);

  if (!currentOsc || !stats) return null;

  return (
    <div className="space-y-8 animate-fade-in pb-12">
        <button onClick={() => setActiveOscId(null)} className="flex items-center gap-2 text-slate-500 hover:text-sky-600 font-bold text-sm">
           <ArrowLeft size={16} /> Voltar ao Município
        </button>
        <div className="bg-white p-6 rounded-2xl border flex flex-col md:flex-row justify-between items-start gap-4">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2"><Building2 className="text-sky-600" />{currentOsc.razao_social}</h2>
            <p className="text-slate-500 font-mono text-xs">{currentOsc.cnpj}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <StatCard title="Repasses Totais" value={stats.totalRepasses} icon={TrendingUp} color="emerald" />
          <StatCard title="Despesas Totais" value={stats.totalDespesas} icon={TrendingDown} color="red" />
          <StatCard title="Saldo Global" value={stats.saldoGeral} icon={DollarSign} color="sky" highlight />
          <StatCard title="Glosas Pendentes" value={stats.glosasPendentes} icon={AlertCircle} color="amber" alert={stats.glosasPendentes > 0}/>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {oscProjects.map(p => (
            <div key={p.id} onClick={() => setActiveProjectId(p.id)} className="card p-6 cursor-pointer hover:border-sky-500">
               <span className="text-[10px] font-bold uppercase bg-slate-100 px-2 py-1 rounded">{p.tipo_concessao}</span>
               <h4 className="text-lg font-bold mt-4">Ajuste {p.numero_ajuste}</h4>
               <p className="text-sm text-slate-500 line-clamp-2 mt-2">{p.objeto_parceria}</p>
            </div>
          ))}
        </div>
    </div>
  );
};

export default OscView;
