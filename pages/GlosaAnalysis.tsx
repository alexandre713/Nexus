import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { StatusGlosa } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import { AlertOctagon, CheckCircle2, ArrowRightLeft, ShieldAlert } from 'lucide-react';

const GlosaAnalysis: React.FC = () => {
  const { projectDespesas, updateDespesa, currentProject } = useAppContext();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const glosadas = projectDespesas.filter(d => d.status_glosa !== StatusGlosa.REGULAR);
  const regular = projectDespesas.filter(d => d.status_glosa === StatusGlosa.REGULAR);

  const selected = projectDespesas.find(d => d.id === selectedId);

  const handleUpdate = (status: StatusGlosa, devolucao: number = 0) => {
    if (!selected) return;
    updateDespesa(selected.id, { status_glosa: status, devolucao_valor: devolucao });
    setSelectedId(null);
  };

  if (!currentProject) return <div className="p-12 text-center text-slate-400">Selecione um projeto para gerenciar glosas.</div>;

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2"><AlertOctagon className="text-amber-500" /> Gestão de Glosas</h2>
          <p className="text-slate-500 text-sm mt-1">Ajuste {currentProject.numero_ajuste}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-amber-50 dark:bg-amber-500/10 rounded-2xl border border-amber-200 dark:border-amber-500/20 shadow-sm">
          <p className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase mb-2">Total Glosado</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(glosadas.reduce((a, b) => a + (b.glosa_valor || 0), 0))}</p>
        </div>
        <div className="p-6 bg-sky-50 dark:bg-sky-500/10 rounded-2xl border border-sky-200 dark:border-sky-500/20 shadow-sm">
          <p className="text-[10px] font-bold text-sky-700 dark:text-sky-400 uppercase mb-2">Devolvido ao Erário</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(glosadas.reduce((a, b) => a + (b.devolucao_valor || 0), 0))}</p>
        </div>
        <div className="p-6 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl border border-emerald-200 dark:border-emerald-500/20 shadow-sm">
          <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase mb-2">Regulares</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(regular.reduce((a, b) => a + (b.valor || 0), 0))}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 card overflow-hidden dark:bg-slate-900 flex flex-col h-[500px]">
          <div className="p-5 border-b dark:border-white/5 bg-slate-50/50 dark:bg-white/5 flex justify-between items-center">
            <h3 className="font-bold dark:text-white flex items-center gap-2"><ShieldAlert size={18} className="text-amber-500"/> Pendências</h3>
            <span className="text-[10px] font-bold bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded-full">{glosadas.length} Registros</span>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar divide-y dark:divide-white/5">
            {glosadas.map(d => (
              <div key={d.id} className={`p-4 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer transition-colors ${selectedId === d.id ? 'bg-sky-50 dark:bg-sky-500/10' : ''}`} onClick={() => setSelectedId(d.id)}>
                <div className="flex justify-between mb-1">
                   <p className="font-bold text-sm dark:text-white">{formatCurrency(d.glosa_valor)}</p>
                   <span className="text-[9px] font-bold uppercase text-amber-600 bg-amber-50 dark:bg-amber-900/30 px-1.5 py-0.5 rounded">{d.status_glosa}</span>
                </div>
                <p className="text-xs text-slate-500 truncate">{d.credor}</p>
                <p className="text-[10px] text-slate-400 mt-1 font-mono">{formatDate(d.data_pagamento)} • Doc: {d.numero_documento}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6 h-fit dark:bg-slate-900">
          <h3 className="font-bold dark:text-white mb-6 flex items-center gap-2"><ArrowRightLeft size={18} /> Regularizar</h3>
          {selected ? (
            <div className="space-y-4 animate-fade-in">
               <div className="p-4 bg-slate-50 dark:bg-white/5 rounded-xl border dark:border-white/10">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Credor</p>
                  <p className="text-sm font-bold dark:text-white">{selected.credor}</p>
                  <p className="text-xl font-bold text-sky-600 mt-2">{formatCurrency(selected.glosa_valor)}</p>
               </div>
               <button onClick={() => handleUpdate(StatusGlosa.GLOSADA_DEVOLVIDA, selected.glosa_valor)} className="w-full btn-primary bg-emerald-600 hover:bg-emerald-700 text-xs">Confirmar Devolução (GRU)</button>
               <button onClick={() => handleUpdate(StatusGlosa.GLOSADA_JUSTIFICADA)} className="w-full btn-secondary text-xs">Aceitar Justificativa</button>
               <button onClick={() => handleUpdate(StatusGlosa.REGULAR)} className="w-full py-2 text-[10px] font-bold text-slate-400 hover:text-red-500 transition-colors uppercase">Remover Glosa</button>
            </div>
          ) : <p className="text-center py-10 text-xs text-slate-400">Selecione um lançamento ao lado.</p>}
        </div>
      </div>
    </div>
  );
};

export default GlosaAnalysis;