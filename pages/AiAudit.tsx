import React, { useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { calculateFinancialProjection, detectAnomaliesInList, Anomaly, FinancialProjection } from '../hooks/useAnalytics';
import { BrainCircuit, ShieldAlert, CheckCircle2, TrendingDown, Clock, AlertTriangle, Building2, ChevronRight, Activity } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import { Link } from 'react-router-dom';

const AiAudit: React.FC = () => {
  const { currentOsc, oscProjects, oscDespesas, oscReceitas, oscDadosMensais, setActiveProjectId } = useAppContext();

  const auditData = useMemo(() => {
    if (!currentOsc) return null;

    let allAnomalies: Anomaly[] = [];
    let projectRisks: { 
        project: any, 
        projection: FinancialProjection, 
        balance: number 
    }[] = [];

    let totalScore = 100;

    oscProjects.forEach(project => {
        // Correção das referências para snake_case
        const pDespesas = oscDespesas.filter(d => d.project_id === project.id);
        const pReceitas = oscReceitas.filter(r => r.project_id === project.id);
        const pRendimentos = oscDadosMensais.filter(m => m.project_id === project.id);
        
        const totalRepasses = pReceitas.reduce((acc, r) => acc + r.valor, 0);
        const totalRendimentos = pRendimentos.reduce((acc, m) => acc + m.rendimentos_financeiros, 0);
        const totalDespesas = pDespesas.reduce((acc, d) => acc + d.valor, 0);
        const totalDevolucoes = pDespesas.reduce((acc, d) => acc + d.devolucao_valor, 0);
        
        const saldoInicial = project.saldo_ano_anterior || 0;
        const currentBalance = (saldoInicial + totalRepasses + totalRendimentos) - (totalDespesas + totalDevolucoes);

        const anomalies = detectAnomaliesInList(pDespesas, project.id, `Ajuste ${project.numero_ajuste}`);
        allAnomalies = [...allAnomalies, ...anomalies];

        const projection = calculateFinancialProjection(project, pDespesas, currentBalance);
        if (projection) {
            projectRisks.push({ project, projection, balance: currentBalance });
        }
    });

    const highSevCount = allAnomalies.filter(a => a.severity === 'high').length;
    const medSevCount = allAnomalies.filter(a => a.severity === 'medium').length;
    const criticalProjCount = projectRisks.filter(p => p.projection.status === 'critical').length;

    totalScore -= (highSevCount * 5) + (medSevCount * 2) + (criticalProjCount * 10);
    totalScore = Math.max(0, totalScore);

    return {
        score: totalScore,
        anomalies: allAnomalies,
        projectRisks: projectRisks.sort((a,b) => a.projection.monthsRunway - b.projection.monthsRunway)
    };
  }, [currentOsc, oscProjects, oscDespesas, oscReceitas, oscDadosMensais]);

  if (!currentOsc) return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400">
        <BrainCircuit size={64} className="mb-4 opacity-20" />
        <h2 className="text-xl font-bold text-slate-600">Selecione uma OSC para auditoria</h2>
      </div>
  );

  if (!auditData) return <div>Processando análise preditiva...</div>;

  const scoreColor = auditData.score >= 80 ? 'text-emerald-500' : auditData.score >= 50 ? 'text-amber-500' : 'text-red-500';
  const scoreBg = auditData.score >= 80 ? 'bg-emerald-50 border-emerald-100' : auditData.score >= 50 ? 'bg-amber-50 border-amber-100' : 'bg-red-50 border-red-100';

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-indigo-600 text-white rounded-xl shadow-lg">
           <BrainCircuit size={24} />
        </div>
        <div>
           <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Auditoria IA & Compliance</h2>
           <p className="text-slate-500 text-sm">Análise preditiva baseada em padrões MROSC para {currentOsc.razao_social}.</p>
        </div>
      </div>

      <div className={`p-8 rounded-2xl border ${scoreBg} flex flex-col md:flex-row items-center justify-between gap-6`}>
         <div className="flex items-center gap-6 text-center md:text-left">
            <div className={`w-24 h-24 rounded-full border-4 border-white flex items-center justify-center text-3xl font-bold bg-white/20 ${scoreColor}`}>
               {auditData.score}
            </div>
            <div>
               <h3 className="text-xl font-bold text-slate-800">Score de Integridade Financeira</h3>
               <p className="text-slate-600 text-sm">Avaliando conformidade de {oscProjects.length} termos de parceria.</p>
            </div>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
         <div className="card h-[500px] overflow-hidden flex flex-col">
            <div className="p-5 border-b flex justify-between items-center bg-slate-50/50">
               <h3 className="font-bold flex items-center gap-2"><ShieldAlert size={18} className="text-amber-500"/> Riscos Detectados</h3>
               <span className="text-xs font-bold bg-slate-200 px-2 py-0.5 rounded-full">{auditData.anomalies.length} Alertas</span>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
               {auditData.anomalies.length === 0 ? (
                  <div className="p-12 text-center text-slate-400">
                     <CheckCircle2 size={32} className="mx-auto mb-2 text-emerald-400" />
                     Nenhum risco detectado no período.
                  </div>
               ) : (
                  auditData.anomalies.map((a, i) => (
                     <div key={i} className="p-4 border-b hover:bg-slate-50 group transition-colors">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{a.project_name}</p>
                        <p className={`text-sm font-bold ${a.severity === 'high' ? 'text-red-600' : 'text-slate-700'}`}>{a.type}</p>
                        <p className="text-xs text-slate-500 leading-relaxed">{a.message}</p>
                     </div>
                  ))
               )}
            </div>
         </div>

         <div className="card h-[500px] overflow-hidden flex flex-col">
            <div className="p-5 border-b bg-slate-50/50 flex justify-between items-center">
               <h3 className="font-bold flex items-center gap-2"><Activity size={18} className="text-sky-500"/> Radar de Sustentabilidade</h3>
               <p className="text-[10px] text-slate-400 font-bold uppercase">Projeção de Caixa</p>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
               {auditData.projectRisks.map((item, i) => (
                  <div key={i} className="p-5 border-b hover:bg-slate-50 transition-colors">
                     <div className="flex justify-between items-start mb-3">
                        <div>
                           <h4 className="font-bold text-sm text-slate-800">Ajuste {item.project.numero_ajuste}</h4>
                           <p className="text-[10px] text-slate-400 line-clamp-1">{item.project.objeto_parceria}</p>
                        </div>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                           item.projection.status === 'critical' ? 'bg-red-50 text-red-600 border-red-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100'
                        }`}>
                           {item.projection.status}
                        </span>
                     </div>
                     <div className="grid grid-cols-2 gap-4 text-xs">
                        <div className="bg-slate-50 p-2 rounded-lg">
                           <p className="text-slate-400 mb-0.5">Fôlego (Runway)</p>
                           <p className="font-bold text-slate-700">{item.projection.monthsRunway.toFixed(1)} meses</p>
                        </div>
                        <div className="bg-slate-50 p-2 rounded-lg">
                           <p className="text-slate-400 mb-0.5">Saldo Projetado</p>
                           <p className={`font-bold ${item.balance < 0 ? 'text-red-500' : 'text-emerald-600'}`}>{formatCurrency(item.balance)}</p>
                        </div>
                     </div>
                  </div>
               ))}
               {auditData.projectRisks.length === 0 && (
                  <div className="p-12 text-center text-slate-400">Sem dados para projeção.</div>
               )}
            </div>
         </div>
      </div>
    </div>
  );
};

export default AiAudit;