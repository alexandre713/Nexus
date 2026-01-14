import React from 'react';
import { formatCurrency } from '../../utils/formatters';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: number;
  icon: LucideIcon;
  color: 'emerald' | 'red' | 'sky' | 'amber' | 'blue';
  highlight?: boolean;
  alert?: boolean;
  subtext?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, color, highlight = false, alert = false, subtext }) => {
  const colors = {
    emerald: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 ring-emerald-100 dark:ring-emerald-500/20',
    red: 'text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-500/10 ring-red-100 dark:ring-red-500/20',
    sky: 'text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-500/10 ring-sky-100 dark:ring-sky-500/20',
    amber: 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 ring-amber-100 dark:ring-amber-500/20',
    blue: 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 ring-blue-100 dark:ring-blue-500/20'
  };

  return (
    <div className={`relative p-6 rounded-2xl border transition-all duration-200 h-full flex flex-col justify-between overflow-hidden ${
      highlight 
        ? 'bg-slate-900 border-slate-800 text-white shadow-xl shadow-slate-950/50' 
        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-white/10 shadow-sm'
    }`}>
      {alert && <span className="absolute top-4 right-4 w-3 h-3 bg-red-500 rounded-full animate-pulse shadow-lg shadow-red-500/50"></span>}
      
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-xl ring-1 ${highlight ? 'bg-white/10 text-white ring-white/20' : colors[color]}`}>
          <Icon size={22} strokeWidth={2.5} />
        </div>
        {subtext && <span className={`text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full ${highlight ? 'bg-white/5 text-slate-300' : 'bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400'}`}>{subtext}</span>}
      </div>

      <div className="space-y-1 relative z-10">
        <p className={`text-[10px] font-extrabold uppercase tracking-widest ${highlight ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'}`}>{title}</p>
        <p className={`text-2xl font-black tracking-tight leading-none ${highlight ? 'text-white' : 'text-slate-900 dark:text-white'}`}>{formatCurrency(value || 0)}</p>
      </div>

      {highlight && <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-sky-500/10 rounded-full blur-2xl pointer-events-none"></div>}
    </div>
  );
};