
import React, { useState, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { Database, Upload, Download, AlertTriangle, FileJson, X, RefreshCw, CheckCircle, ShieldCheck, HardDrive, FileWarning, Building2, Loader2 } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import ConfirmDialog from '../components/ConfirmDialog';

const BackupRestore: React.FC = () => {
  const { downloadBackup, validateBackup, applyRestore, resetAllData, oscs, projects } = useAppContext();
  const { addToast } = useToast();
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [restoreProgress, setRestoreProgress] = useState('');
  const [pendingData, setPendingData] = useState<any | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const handleDownload = () => {
    downloadBackup();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setRestoreProgress('Analisando arquivo de backup...');
    try {
      const data = await validateBackup(file);
      setPendingData(data);
      setShowConfirmModal(true);
    } catch (error: any) {
      console.error(error);
      addToast(error.message || 'Erro ao processar arquivo.', 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } finally {
      setIsProcessing(false);
      setRestoreProgress('');
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingData) return;
    
    setIsProcessing(true);
    try {
      await applyRestore(pendingData, (msg) => {
        setRestoreProgress(msg);
      });
      addToast('Backup restaurado com sucesso!', 'success');
      setShowConfirmModal(false);
    } catch (error) {
      addToast('Falha crítica na restauração dos dados.', 'error');
    } finally {
      setIsProcessing(false);
      setRestoreProgress('');
    }
  };

  const handleCloseModal = () => {
    if (isProcessing) return; // Bloqueia fechar durante restauração
    setShowConfirmModal(false);
    setPendingData(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleReset = () => {
    resetAllData();
    setShowResetConfirm(false);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-20">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-white/5 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl shadow-lg shadow-slate-900/20">
            <ShieldCheck size={28} />
          </div>
          <div>
             <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Central de Segurança</h2>
             <p className="text-slate-500 dark:text-slate-400 text-sm">Gerencie backups globais de todas as OSCs e Projetos.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium bg-slate-50 dark:bg-white/5 px-3 py-2 rounded-lg text-slate-500 dark:text-slate-400 border border-slate-100 dark:border-white/5">
            <HardDrive size={14} className="text-emerald-500"/>
            <span>Persistência em Nuvem Ativa</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* CARD 1: EXPORTAR (BACKUP) */}
        <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-850 p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-white/5 relative overflow-hidden flex flex-col justify-between group h-full">
            <div className="absolute top-0 right-0 w-40 h-40 bg-sky-100/50 dark:bg-sky-500/5 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
            
            <div>
                <div className="w-12 h-12 bg-sky-100 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400 rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform duration-300">
                    <Download size={24} />
                </div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Backup Geral do Sistema</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-6">
                    Gere um arquivo JSON contendo <strong>todas as OSCs, todos os Projetos e todos os Lançamentos</strong> do banco de dados.
                </p>

                <div className="bg-white/80 dark:bg-white/5 backdrop-blur border border-slate-100 dark:border-white/5 rounded-xl p-4 mb-8 space-y-2">
                    <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>Organizações</span>
                        <span className="font-bold text-slate-800 dark:text-white">{oscs.length}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>Termos Ativos</span>
                        <span className="font-bold text-slate-800 dark:text-white">{projects.length}</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-white/10 h-1 mt-2 rounded-full overflow-hidden">
                        <div className="bg-emerald-500 h-full w-full animate-pulse"></div>
                    </div>
                    <p className="text-[10px] text-emerald-600 dark:text-emerald-400 text-center font-bold pt-1 uppercase tracking-tighter">Sincronização Ativa</p>
                </div>
            </div>

            <button 
                onClick={handleDownload} 
                className="w-full btn-primary bg-sky-600 hover:bg-sky-700 shadow-sky-200 dark:shadow-none border-transparent py-4 text-base"
            >
                <Database size={20} />
                Baixar Backup Geral
            </button>
        </div>

        {/* CARD 2: IMPORTAR (RESTORE) */}
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-white/5 flex flex-col justify-between h-full">
            <div>
                <div className="w-12 h-12 bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center mb-6 shadow-sm">
                    <Upload size={24} />
                </div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Restaurar Backup Geral</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-6">
                    Importe um backup geral para restaurar o estado completo do sistema. Esta ação <strong>sobrescreve</strong> dados conflitantes.
                </p>
            </div>
            
            <div 
                className={`flex-1 min-h-[200px] border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 group relative overflow-hidden ${
                    isProcessing 
                    ? 'border-slate-200 bg-slate-50 dark:bg-white/5 pointer-events-none' 
                    : 'border-slate-300 dark:border-white/10 hover:border-amber-400 hover:bg-amber-50/30 dark:hover:bg-amber-500/5'
                }`}
                onClick={() => fileInputRef.current?.click()}
            >
                <input 
                    type="file" 
                    accept=".json" 
                    className="hidden" 
                    ref={fileInputRef}
                    onChange={handleFileChange} 
                />
                
                {isProcessing ? (
                    <div className="flex flex-col items-center animate-fade-in p-6">
                        <Loader2 className="animate-spin text-amber-500 mb-4" size={40} />
                        <span className="text-amber-600 dark:text-amber-400 font-bold text-sm text-center">{restoreProgress}</span>
                    </div>
                ) : (
                    <div className="flex flex-col items-center p-6 group-hover:scale-105 transition-transform duration-300">
                        <FileJson size={40} className="text-slate-300 dark:text-slate-700 group-hover:text-amber-500 mb-4 transition-colors" />
                        <span className="text-slate-600 dark:text-slate-300 font-bold text-sm mb-1 group-hover:text-amber-700 dark:group-hover:text-amber-400">
                            Selecionar Arquivo Backup
                        </span>
                        <span className="text-slate-400 text-xs uppercase font-bold tracking-widest">
                            JSON Global
                        </span>
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* DANGER ZONE */}
      <div className="mt-12 pt-8 border-t border-slate-200 dark:border-white/5">
        <div className="bg-red-50/50 dark:bg-red-500/5 rounded-2xl border border-red-100 dark:border-red-500/20 p-6 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-start gap-4">
                <div className="p-3 bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 rounded-xl shrink-0">
                    <AlertTriangle size={24} />
                </div>
                <div>
                    <h3 className="text-lg font-bold text-red-900 dark:text-red-400">Zona de Perigo</h3>
                    <p className="text-red-700/70 dark:text-slate-400 text-sm max-w-xl mt-1">
                        A ação de reset irá apagar permanentemente todas as OSCs e Projetos vinculados a este ambiente.
                    </p>
                </div>
            </div>
            <button 
                onClick={() => setShowResetConfirm(true)} 
                className="w-full md:w-auto px-6 py-3 bg-white dark:bg-slate-900 border-2 border-red-100 dark:border-red-500/20 text-red-600 font-bold rounded-xl hover:bg-red-50 dark:hover:bg-red-500/10 transition-all shadow-sm"
            >
                Resetar Banco Local
            </button>
        </div>
      </div>

      {/* MODAL DE CONFIRMAÇÃO DE RESTORE */}
      {showConfirmModal && pendingData && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm transition-opacity" onClick={handleCloseModal} />
          
          <div className="relative bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg shadow-2xl animate-scale-in border border-slate-100 dark:border-white/10 overflow-hidden flex flex-col max-h-[90vh]">
            
            <div className="px-8 py-6 bg-slate-50 dark:bg-white/5 border-b dark:border-white/10 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-800 dark:text-white text-xl flex items-center gap-2">
                   <CheckCircle className="text-emerald-500" size={24} />
                   Backup Detectado
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">Revise os dados antes de aplicar a restauração global.</p>
              </div>
              {!isProcessing && (
                <button onClick={handleCloseModal} className="text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-200 dark:hover:bg-white/10 transition-colors">
                    <X size={20} />
                </button>
              )}
            </div>

            <div className="p-8 overflow-y-auto custom-scrollbar">
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-500/30 rounded-xl p-4 mb-6 flex gap-3">
                 <AlertTriangle className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" size={18} />
                 <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                    <strong>Ação Crítica:</strong> Esta restauração irá mesclar/sobrescrever o banco de dados atual com {pendingData.oscs?.length || 0} OSCs e seus respectivos projetos.
                 </p>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                 <div className="p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border dark:border-white/10">
                    <span className="block text-2xl font-bold dark:text-white">{pendingData.oscs?.length || 0}</span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">OSCs</span>
                 </div>
                 <div className="p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border dark:border-white/10">
                    <span className="block text-2xl font-bold dark:text-white">{pendingData.projects?.length || 0}</span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Projetos</span>
                 </div>
                 <div className="p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border dark:border-white/10">
                    <span className="block text-xl font-bold text-emerald-600">{pendingData.receitas?.length || 0}</span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Receitas</span>
                 </div>
                 <div className="p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border dark:border-white/10">
                    <span className="block text-xl font-bold text-red-500">{pendingData.despesas?.length || 0}</span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Despesas</span>
                 </div>
              </div>
              
              {isProcessing && (
                <div className="mt-6 flex flex-col items-center">
                   <Loader2 className="animate-spin text-sky-500 mb-2" size={32} />
                   <p className="text-sm font-bold text-sky-600 dark:text-sky-400">{restoreProgress}</p>
                </div>
              )}
            </div>

            <div className="px-8 py-5 bg-slate-50 dark:bg-white/5 border-t dark:border-white/10 flex gap-3">
              <button disabled={isProcessing} onClick={handleCloseModal} className="flex-1 btn-secondary py-3">
                Cancelar
              </button>
              <button disabled={isProcessing} onClick={handleConfirmRestore} className="flex-1 btn-primary py-3 bg-slate-900 dark:bg-white">
                {isProcessing ? 'Processando...' : 'Restaurar Tudo'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog 
        isOpen={showResetConfirm}
        title="APAGAR DADOS LOCAIS?"
        message="Esta ação limpa o cache do navegador. Seus dados na nuvem (Supabase) permanecerão intactos, mas a sessão local será reiniciada."
        variant="danger"
        onConfirm={handleReset}
        onCancel={() => setShowResetConfirm(false)}
      />
    </div>
  );
};

export default BackupRestore;
