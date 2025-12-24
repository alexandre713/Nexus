import React from 'react';
import { AlertTriangle, X, Info, AlertOctagon } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'info';
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Componente de diálogo de confirmação estilizado.
 * Substitui o window.confirm() nativo por uma UI consistente.
 */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'warning',
  onConfirm,
  onCancel
}) => {
  if (!isOpen) return null;

  const variantStyles = {
    danger: {
      icon: <AlertOctagon size={32} />,
      iconBg: 'bg-red-100 dark:bg-red-900/30 text-red-600',
      button: 'bg-red-600 hover:bg-red-700 text-white shadow-red-500/20'
    },
    warning: {
      icon: <AlertTriangle size={32} />,
      iconBg: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600',
      button: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-500/20'
    },
    info: {
      icon: <Info size={32} />,
      iconBg: 'bg-sky-100 dark:bg-sky-900/30 text-sky-600',
      button: 'bg-sky-600 hover:bg-sky-700 text-white shadow-sky-500/20'
    }
  };

  const styles = variantStyles[variant];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/60 dark:bg-black/70 backdrop-blur-sm transition-opacity animate-fade-in" 
        onClick={onCancel}
        aria-hidden="true"
      />
      
      {/* Dialog Body */}
      <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-md w-full overflow-hidden animate-scale-in border border-slate-200 dark:border-white/10">
        {/* Top Close Button */}
        <button 
          onClick={onCancel}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          aria-label="Fechar"
        >
          <X size={20} />
        </button>

        <div className="p-8 text-center">
          {/* Visual Icon */}
          <div className={`w-20 h-20 ${styles.iconBg} rounded-full flex items-center justify-center mx-auto mb-6`}>
            {styles.icon}
          </div>

          {/* Text Content */}
          <h3 id="confirm-title" className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
            {title}
          </h3>

          <p id="confirm-message" className="text-slate-600 dark:text-slate-400 leading-relaxed mb-8">
            {message}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={onCancel}
              className="flex-1 btn-secondary order-2 sm:order-1"
            >
              {cancelLabel}
            </button>
            <button
              onClick={() => {
                onConfirm();
                onCancel();
              }}
              className={`flex-1 px-6 py-3.5 rounded-xl font-bold transition-all shadow-lg active:scale-[0.98] order-1 sm:order-2 ${styles.button}`}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;