import React, { useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAppContext } from '../../context/AppContext';
import { formatCurrency, safeSum, roundFinancial } from '../../utils/formatters';
import { normalizeCategory } from '../../utils/csvHelper';
import { ArrowLeft, Building2 } from 'lucide-react';
import { CategoriaDespesa } from '../../types';

interface MetricBoxProps {
  label: string;
  value: number;
  color: string;
  bg?: string;
}

const MetricBox: React.FC<MetricBoxProps> = ({ label, value, color, bg = 'bg-white' }) => (
  <div className={`p-5 rounded-xl border ${bg} shadow-sm`}>
    <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">{label}</p>
    <p className={`text-xl font-bold ${color}`}>{formatCurrency(value)}</p>
  </div>
);

const StatSmall: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">{label}</p>
    <p className="text-sm font-bold text-slate-700">{value || 'N/A'}</p>
  </div>
);

const TransparencyProject: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { projects, oscs, receitas, despesas, dadosMensais } = useAppContext();

  const project = useMemo(() => projects.find(p => p.id === id), [projects, id]);
  const osc = useMemo(() => project ? oscs.find(o => o.id === project.osc_id) : null, [oscs, project]);

  const stats = useMemo(() => {
    if (!project) return null;

    const pReceitas = receitas.filter(r => r.project_id === project.id);
    const pDespesas = despesas.filter(d => d.project_id === project.id);
    const pRendimentos = dadosMensais.filter(m => m.project_id === project.id);

    const totalRepasses = safeSum(pReceitas.map(r => r.valor));
    const totalRendimentos = safeSum(pRendimentos.map(m => m.rendimentos_financeiros));
    const totalDespesas = safeSum(pDespesas.map(d => d.valor));
    const saldoInicial = project.saldo_ano_anterior || 0;
    
    // Saldo real disponível no portal da transparência
    const saldoAtual = roundFinancial((saldoInicial + totalRepasses + totalRendimentos) - totalDespesas);

    const catMap = new Map<string, number>();
    pDespesas.forEach(d => {
       const cat = normalizeCategory(d.categoria);
       catMap.set(cat, roundFinancial((catMap.get(cat) || 0) + d.valor));
    });
    
    const categoryData = Array.from(catMap.entries()).map(([name, value]) => ({ name, value }));
    const maskedExpenses = [...pDespesas].sort((a, b) => b.data_pagamento.localeCompare(a.data_pagamento));

    return { totalRepasses, totalRendimentos, totalDespesas, saldoAtual, categoryData, maskedExpenses };
  }, [project, receitas, despesas, dadosMensais]);

  if (!project || !project.publicado) return <div className="p-12 text-center">Projeto não disponível.</div>;

  return (
    <div className="space-y-8 animate-fade-in">
      <Link to="/transparencia" className="text-sm font-bold text-slate-500 hover:text-sky-600 flex items-center gap-2">
        <ArrowLeft size={16} /> Voltar ao Portal
      </Link>

      <div className="bg-white p-8 rounded-2xl border border-slate-200">
         <span className="text-[10px] font-bold uppercase tracking-widest bg-sky-50 text-sky-700 px-3 py-1 rounded">{project.tipo_concessao}</span>
         <h1 className="text-3xl font-bold mt-4">Ajuste Nº {project.numero_ajuste}</h1>
         <p className="text-slate-500 flex items-center gap-2 mt-2"><Building2 size={18} /> {osc?.razao_social}</p>
         <div className="bg-slate-50 p-6 rounded-xl mt-6">
            <h4 className="text-[10px] font-bold uppercase text-slate-400 mb-2">Objeto da Parceria</h4>
            <p className="text-slate-700 italic">"{project.objeto_parceria}"</p>
         </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
         <MetricBox label="Recebido (Repasses)" value={stats?.totalRepasses || 0} color="text-emerald-600" />
         <MetricBox label="Rendimentos" value={stats?.totalRendimentos || 0} color="text-blue-600" />
         <MetricBox label="Executado (Despesas)" value={stats?.totalDespesas || 0} color="text-red-500" />
         <MetricBox label="Saldo em Conta" value={stats?.saldoAtual || 0} color="text-slate-900" bg="bg-slate-50" />
      </div>

      <div className="card overflow-hidden">
         <div className="p-5 border-b bg-slate-50/50 font-bold">Histórico de Lançamentos</div>
         <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
               <thead className="bg-slate-50 text-slate-400 font-bold uppercase text-[10px]">
                  <tr><th className="p-4">Data</th><th className="p-4">Credor</th><th className="p-4">Categoria</th><th className="p-4 text-right">Valor</th></tr>
               </thead>
               <tbody className="divide-y">
                  {stats?.maskedExpenses.map(d => (
                     <tr key={d.id} className="hover:bg-slate-50">
                        <td className="p-4">{new Date(d.data_pagamento).toLocaleDateString()}</td>
                        <td className="p-4 font-medium">{d.categoria === CategoriaDespesa.RH ? 'SIGILO / PESSOAL' : d.credor}</td>
                        <td className="p-4"><span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-slate-100 rounded">{d.categoria}</span></td>
                        <td className="p-4 text-right font-bold">{formatCurrency(d.valor)}</td>
                     </tr>
                  ))}
               </tbody>
            </table>
         </div>
      </div>
    </div>
  );
};

export default TransparencyProject;