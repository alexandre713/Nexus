import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider, useAppContext } from './context/AppContext';
import { ToastProvider } from './context/ToastContext';
import ErrorBoundary from './components/ErrorBoundary';
import { Loader2, Database } from 'lucide-react';

// Components
import Layout from './components/Layout';
import PublicLayout from './components/PublicLayout'; 
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Settings from './pages/Settings';
import AdminSettings from './pages/AdminSettings';
import Transactions from './pages/Transactions';
import GlosaAnalysis from './pages/GlosaAnalysis';
import AdvancedReports from './pages/AdvancedReports';
import BackupRestore from './pages/BackupRestore';
import ImportModels from './pages/ImportModels';
import OscAnalytics from './pages/OscAnalytics';
import AiAudit from './pages/AiAudit';

// Transparency Pages
import TransparencyHome from './pages/transparency/TransparencyHome';
import TransparencyProject from './pages/transparency/TransparencyProject';

interface PrivateRouteProps {
  children: React.ReactNode;
}

const PrivateRoute: React.FC<PrivateRouteProps> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
};

/**
 * AppContent handles the global "Restoring" state to prevent sub-components
 * from crashing due to inconsistent data in memory before a full reload.
 */
const AppContent: React.FC = () => {
  const { isRestoring } = useAppContext();

  if (isRestoring) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-white p-6">
        <div className="w-20 h-20 bg-sky-500/20 rounded-3xl flex items-center justify-center mb-8 animate-pulse border border-sky-500/30 shadow-2xl shadow-sky-500/20">
          <Database className="text-sky-400" size={40} />
        </div>
        <div className="flex items-center gap-3 mb-4">
          <Loader2 className="animate-spin text-sky-500" size={24} />
          <h2 className="text-2xl font-bold tracking-tight">Restaurando Dados</h2>
        </div>
        <p className="text-slate-400 text-center max-w-xs animate-pulse">
          Por favor, aguarde. Estamos reconfigurando seu ambiente de parcerias...
        </p>
        <div className="mt-12 w-full max-w-[200px] h-1 bg-white/5 rounded-full overflow-hidden">
          <div className="h-full bg-sky-500 animate-[loading_2s_infinite]"></div>
        </div>
        <style>{`
          @keyframes loading {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <HashRouter>
      <Routes>
        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />
        
        {/* Public Transparency Portal Routes (No Auth Required) */}
        <Route path="/transparencia" element={<PublicLayout />}>
          <Route index element={<TransparencyHome />} />
          <Route path="termo/:id" element={<TransparencyProject />} />
        </Route>

        {/* Private Admin Routes */}
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index element={
            <ErrorBoundary variant="section" name="Dashboard">
              <Dashboard />
            </ErrorBoundary>
          } />
          <Route path="analise-osc" element={
            <ErrorBoundary variant="section" name="Análise Estratégica">
              <OscAnalytics />
            </ErrorBoundary>
          } />
          <Route path="auditoria-ia" element={
            <ErrorBoundary variant="section" name="Auditoria IA">
              <AiAudit />
            </ErrorBoundary>
          } />
          <Route path="dados-osc" element={
            <ErrorBoundary variant="section" name="Configurações de OSC">
              <Settings />
            </ErrorBoundary>
          } />
          <Route path="movimentacao" element={
            <ErrorBoundary variant="section" name="Lançamentos">
              <Transactions />
            </ErrorBoundary>
          } />
          <Route path="analise-glosa" element={
            <ErrorBoundary variant="section" name="Gestão de Glosas">
              <GlosaAnalysis />
            </ErrorBoundary>
          } />
          <Route path="relatorios" element={
            <ErrorBoundary variant="section" name="Relatórios">
              <AdvancedReports />
            </ErrorBoundary>
          } />
          <Route path="modelos" element={
            <ErrorBoundary variant="section" name="Modelos de Importação">
              <ImportModels />
            </ErrorBoundary>
          } />
          <Route path="configuracoes" element={
            <ErrorBoundary variant="section" name="Configurações do Sistema">
              <AdminSettings />
            </ErrorBoundary>
          } />
          <Route path="backup" element={
            <ErrorBoundary variant="section" name="Backup e Segurança">
              <BackupRestore />
            </ErrorBoundary>
          } />
        </Route>
      </Routes>
    </HashRouter>
  );
};

const App: React.FC = () => {
  return (
    <ErrorBoundary variant="global">
      <ToastProvider>
        <AuthProvider>
          <AppProvider>
            <AppContent />
          </AppProvider>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
};

export default App;