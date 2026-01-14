
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ArrowRight, Lock, Mail, Hexagon, ShieldCheck, Info, Globe, Loader2, CheckCircle2, Zap } from 'lucide-react';

const Login: React.FC = () => {
  const { login, loginAsDev, isAuthenticated, resetPassword } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  
  // Credenciais limpas conforme solicitado
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Detecta se estamos em ambiente de desenvolvimento
  const isDevelopment = process.env.NODE_ENV === 'development';

  useEffect(() => {
    setMounted(true);
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const { error: authError } = await login(email, password);

    if (authError) {
      if (authError.message.includes('Invalid login')) {
        setError('E-mail ou senha incorretos.');
      } else if (authError.message.includes('Email not confirmed')) {
        setError('Confirme seu e-mail institucional antes de acessar.');
      } else {
        setError(authError.message);
      }
      setIsLoading(false);
    } else {
      addToast('Acesso concedido com sucesso.', 'success');
      navigate('/');
    }
  };

  const handleDevLogin = () => {
    loginAsDev();
    addToast('Acesso de Demonstração ativado.', 'info');
    navigate('/');
  };

  const handleForgotPassword = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!email) {
      addToast('Digite seu e-mail institucional primeiro.', 'warning');
      return;
    }
    
    setIsLoading(true);
    const { error: resetError } = await resetPassword(email);
    setIsLoading(false);
    
    if (resetError) {
      addToast(resetError.message, 'error');
    } else {
      addToast('E-mail de recuperação enviado! Verifique sua caixa de entrada.', 'success');
    }
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-[#f8fafc] dark:bg-slate-950 flex items-center justify-center p-4 sm:p-6 lg:p-0 transition-colors duration-500">
      <div className="absolute inset-0 bg-aurora pointer-events-none opacity-30 dark:opacity-40 mix-blend-multiply dark:mix-blend-normal"></div>
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] pointer-events-none"></div>
      
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-0 z-10">
        <div className={`flex flex-col justify-center items-start lg:p-12 lg:pl-20 transition-all duration-1000 ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
           <div className="lg:hidden w-full flex flex-col items-center mb-8 text-center">
              <div className="w-14 h-14 bg-slate-900 dark:bg-gradient-to-br dark:from-white dark:to-slate-200 rounded-2xl flex items-center justify-center shadow-lg mb-4">
                 <Hexagon size={28} className="text-white dark:text-slate-900 fill-current" />
              </div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Nexos<span className="text-sky-500">.</span></h1>
           </div>

           <div className="hidden lg:block space-y-8">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/5 dark:bg-white/10 border border-slate-900/10 dark:border-white/10 backdrop-blur-md text-slate-700 dark:text-sky-400 text-xs font-bold uppercase tracking-widest shadow-sm">
                 <ShieldCheck size={14} className="text-sky-600 dark:text-sky-400" />
                 <span>Ambiente Governamental Seguro</span>
              </div>
              <h1 className="text-6xl font-bold text-slate-900 dark:text-white leading-[1.1] tracking-tight">
                 Gestão <br/>
                 <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-600 to-indigo-600 dark:from-sky-500 dark:to-indigo-500">MROSC</span> Inteligente.
              </h1>
              <p className="text-lg text-slate-600 dark:text-slate-400 max-w-md leading-relaxed font-medium">
                 Plataforma oficial para o monitoramento, auditoria por IA e transparência de parcerias com o Terceiro Setor.
              </p>
           </div>
        </div>

        <div className="flex justify-center lg:justify-end lg:pr-20">
           <div className={`w-full max-w-[420px] glass-panel rounded-3xl p-8 sm:p-10 relative overflow-hidden transition-all duration-1000 delay-200 ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
              <div className="relative z-10">
                 <div className="mb-8">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Acesso ao Painel</h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">Entre com suas credenciais ou use o acesso rápido.</p>
                 </div>

                 {/* Botão de Acesso Rápido - Destaque em Desenvolvimento */}
                 {(isDevelopment || !email) && (
                   <button 
                      onClick={handleDevLogin}
                      className="w-full flex items-center justify-center gap-3 py-4 mb-8 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold shadow-lg shadow-sky-500/20 transition-all hover:-translate-y-0.5 active:scale-95 group"
                   >
                      <Zap size={20} className="fill-current text-sky-200 group-hover:animate-pulse" />
                      Acesso Rápido (Demonstração)
                   </button>
                 )}

                 <div className="flex items-center gap-4 opacity-40 mb-8">
                    <div className="h-px flex-1 bg-slate-300 dark:bg-slate-800"></div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Login Institucional</span>
                    <div className="h-px flex-1 bg-slate-300 dark:bg-slate-800"></div>
                 </div>

                 <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="space-y-1.5">
                       <label className="text-xs font-bold text-slate-700 dark:text-slate-400 ml-1 uppercase tracking-wider">E-mail Institucional</label>
                       <div className="relative group">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                             <Mail size={18} className="text-slate-400 group-focus-within:text-sky-600 transition-colors" />
                          </div>
                          <input
                             type="email"
                             value={email}
                             onChange={(e) => setEmail(e.target.value)}
                             className="input-premium pl-11"
                             placeholder="nome@municipio.sp.gov.br"
                             required
                          />
                       </div>
                    </div>

                    <div className="space-y-1.5">
                       <div className="flex justify-between items-center ml-1">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-400 uppercase tracking-wider">Senha</label>
                          <button onClick={handleForgotPassword} className="text-xs font-semibold text-sky-600 hover:underline">Esqueceu?</button>
                       </div>
                       <div className="relative group">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                             <Lock size={18} className="text-slate-400 group-focus-within:text-sky-600 transition-colors" />
                          </div>
                          <input
                             type="password"
                             value={password}
                             onChange={(e) => setPassword(e.target.value)}
                             className="input-premium pl-11"
                             placeholder="••••••••"
                             required
                          />
                       </div>
                    </div>

                    {error && (
                       <div className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl flex items-center gap-3 text-red-600 dark:text-red-400 text-sm">
                          <Info size={18} className="shrink-0" />
                          <span>{error}</span>
                       </div>
                    )}

                    <button type="submit" disabled={isLoading} className="btn-secondary w-full flex items-center justify-center gap-2 border-2 border-slate-200 dark:border-slate-700">
                       {isLoading ? <Loader2 size={20} className="animate-spin" /> : <>Entrar <ArrowRight size={18} /></>}
                    </button>
                 </form>

                 <div className="my-8 flex items-center gap-4 opacity-60">
                    <div className="h-px flex-1 bg-slate-300 dark:bg-slate-800"></div>
                    <span className="text-xs font-bold text-slate-400 uppercase">Público</span>
                    <div className="h-px flex-1 bg-slate-300 dark:bg-slate-800"></div>
                 </div>

                 <Link to="/transparencia" className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition-all text-sm font-semibold">
                    <Globe size={18} className="text-sky-600" /> Portal da Transparência Ativa
                 </Link>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
