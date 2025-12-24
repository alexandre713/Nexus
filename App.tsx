import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import { ToastProvider } from './context/ToastContext';
import ErrorBoundary from './components/ErrorBoundary';

// Components
import Layout from './components/Layout';
import PublicLayout from './components/PublicLayout'; // New Layout
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Settings from './pages/Settings';
import AdminSettings from './pages/AdminSettings'; // New Page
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

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <AppProvider>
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
                  <Route index element={<Dashboard />} />
                  <Route path="analise-osc" element={<OscAnalytics />} />
                  <Route path="auditoria-ia" element={<AiAudit />} />
                  <Route path="dados-osc" element={<Settings />} />
                  <Route path="movimentacao" element={<Transactions />} />
                  <Route path="analise-glosa" element={<GlosaAnalysis />} />
                  <Route path="relatorios" element={<AdvancedReports />} />
                  <Route path="modelos" element={<ImportModels />} />
                  <Route path="configuracoes" element={<AdminSettings />} />
                  <Route path="backup" element={<BackupRestore />} />
                </Route>
              </Routes>
            </HashRouter>
          </AppProvider>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
};

export default App;