
import React from 'react';
import { Calendar, ChevronDown } from 'lucide-react';

interface YearSelectorProps {
  selectedYear: number | 'all';
  onChange: (year: number | 'all') => void;
  className?: string;
}

/**
 * Seletor de exercício financeiro para dashboards e relatórios.
 */
const YearSelector: React.FC<YearSelectorProps> = ({ selectedYear, onChange, className = '' }) => {
  const currentYear = new Date().getFullYear();
  const previousYear = currentYear - 1;

  return (
    <div className={`relative inline-block ${className}`}>
      <div className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl shadow-sm focus-within:border-sky-500 transition-all">
        <Calendar size={16} className="text-slate-400" />
        <select
          value={selectedYear}
          onChange={(e) => {
            const val = e.target.value;
            onChange(val === 'all' ? 'all' : parseInt(val));
          }}
          className="bg-transparent text-xs font-black uppercase tracking-widest text-slate-700 dark:text-white outline-none cursor-pointer pr-4 appearance-none"
        >
          <option value={currentYear}>Exercício {currentYear}</option>
          <option value={previousYear}>Exercício {previousYear}</option>
          <option value="all">Todo o Período</option>
        </select>
        <div className="absolute right-3 pointer-events-none text-slate-400">
          <ChevronDown size={14} />
        </div>
      </div>
    </div>
  );
};

export default YearSelector;
