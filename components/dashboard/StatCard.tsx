import React from 'react';
import { formatCurrency } from '../../utils/formatters';

interface StatCardProps {
  title: string;
  value: number;
  icon: any;
  color: 'emerald' | 'red' | 'sky' | 'amber' | 'blue';
  highlight?: boolean;
  alert?: boolean;
  subtext?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, color, highlight = false, alert = false, subtext }) => {
  const colors = {
    emerald: 'text-emerald-600 bg-emerald-50 ring-emerald-100',
    red: 'text-red-600 bg-red-50 ring-red-100',
    sky: 'text-sky-600 bg-sky-50 ring-sky-100',
    amber: 'text-amber-600 bg-amber-50 ring-amber-100',
    blue: 'text-blue-600 bg-blue-50 ring-blue-100'
  };

  return (
    <div className={`relative p-5 rounded-2xl border transition-all duration-200 h-full flex flex-col justify-between ${
      highlight 
        ? 'bg-slate-900 border-slate-900 text-white shadow-xl shadow-slate-900/20' 
        : 'bg-white border-slate-100 shadow-soft'
    }`}>
      {alert && <span className="absolute top-4 right-4 w-3 h-3 bg-red-500 rounded-full animate-pulse shadow-lg shadow-red-500/50"></span>}
      <div className="flex items-center justify-between mb-3">
        <div className={`p-2.5 rounded-xl ${highlight ? 'bg-white/10 text-white' : colors[color]}`}><Icon size={20} /></div>
        {subtext && <span className="text-[9px] font-bold uppercase tracking-wider opacity-60">{subtext}</span>}
      </div>
      <div className="space-y-1">
        <p className={`text-[10px] font-bold uppercase tracking-wide ${highlight ? 'text-slate-400' : 'text-slate-400'}`}>{title}</p>
        <p className={`text-xl font-bold tracking-tight ${highlight ? 'text-white' : 'text-slate-900'}`}>{formatCurrency(value || 0)}</p>
      </div>
    </div>
  );
};