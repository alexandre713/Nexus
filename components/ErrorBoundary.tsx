
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw, RefreshCcw } from 'lucide-react';

interface Props {
  children?: ReactNode;
  variant?: 'global' | 'section';
  name?: string;
}

interface State {
  hasError: boolean;
  error: any;
}

/**
 * ErrorBoundary component to catch rendering errors and display fallback UI.
 */
// Fix: Use React.Component explicitly to resolve property resolution for state, props, and setState
class ErrorBoundary extends React.Component<Props, State> {
  // Fix: Standardize constructor and initialize state to resolve property 'state' errors
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null
    };
  }

  public static getDerivedStateFromError(error: any): State {
    return { hasError: true, error };
  }

  // Fix: Ensure props access is correctly recognized by using this.props
  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error(`ErrorBoundary [${this.props.name || 'Componente'}]:`, error, errorInfo);
  }

  // Fix: Use arrow function for reset handler to ensure 'this' context and setState access
  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  // Fix: Ensure proper access to state and props in render method to resolve related errors
  public render() {
    const { hasError, error } = this.state;
    const { children, variant = 'global', name = '' } = this.props;

    if (hasError) {
      const errorMessage = typeof error === 'string' ? error : (error?.message || 'Erro inesperado no componente');

      if (variant === 'section') {
        return (
          <div className="p-8 bg-white dark:bg-slate-900 rounded-3xl border border-red-100 dark:border-red-900/20 shadow-sm flex flex-col items-center justify-center text-center animate-fade-in">
            <div className="w-12 h-12 bg-red-50 dark:bg-red-500/10 rounded-2xl flex items-center justify-center text-red-500 mb-4">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-1">
              Erro em {name || 'esta seção'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 max-w-sm">
              {errorMessage}
            </p>
            <button
              onClick={this.handleReset}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-white text-xs font-bold rounded-xl transition-all"
            >
              <RefreshCcw size={14} />
              Tentar Novamente
            </button>
          </div>
        );
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
          <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-lg max-w-md w-full text-center border border-slate-100 dark:border-white/5">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6 text-red-500">
              <AlertTriangle size={32} />
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Ops! Algo deu errado.</h1>
            <p className="text-slate-500 dark:text-slate-400 mb-6">
              Ocorreu um erro crítico na aplicação.
            </p>
            <div className="p-4 bg-slate-100 dark:bg-black/20 rounded-lg text-left text-xs text-slate-600 dark:text-slate-400 font-mono mb-6 overflow-auto max-h-32">
              {errorMessage}
            </div>
            <button
              onClick={() => window.location.reload()}
              className="w-full flex items-center justify-center gap-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold py-3 px-6 rounded-xl hover:opacity-90 transition-colors"
            >
              <RotateCcw size={20} />
              Recarregar Aplicação
            </button>
          </div>
        </div>
      );
    }

    return children;
  }
}

export default ErrorBoundary;
