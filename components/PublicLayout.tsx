import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { Hexagon, LogIn, ExternalLink } from 'lucide-react';

const PublicLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-900">
      {/* Public Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-20 flex items-center justify-between">
          <Link to="/transparencia" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
             <div className="w-10 h-10 bg-sky-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-sky-600/20">
               <Hexagon size={24} className="fill-current" />
             </div>
             <div>
               <h1 className="text-lg font-bold tracking-tight text-slate-900 leading-tight">Portal da Transparência</h1>
               <p className="text-[10px] text-slate-500 font-medium tracking-wider uppercase">Parcerias MROSC</p>
             </div>
          </Link>

          <div className="flex items-center gap-4">
            <Link 
              to="/login" 
              className="hidden md:flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-sky-600 px-4 py-2 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <LogIn size={18} />
              Acesso Gestor
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-12">
        <Outlet />
      </main>

      {/* Public Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12">
        <div className="max-w-7xl mx-auto px-4 md:px-8 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-2 text-white font-bold text-lg mb-4">
               <Hexagon size={20} className="text-sky-500" /> Nexos Transparência
            </div>
            <p className="leading-relaxed opacity-80 max-w-xs">
              Plataforma de transparência ativa para monitoramento e fiscalização de parcerias públicas com o Terceiro Setor.
            </p>
          </div>
          <div>
            <h4 className="text-white font-bold mb-4 uppercase text-xs tracking-wider">Links Úteis</h4>
            <ul className="space-y-2">
              <li><a href="#" className="hover:text-sky-400 transition-colors">Portal da Prefeitura</a></li>
              <li><a href="#" className="hover:text-sky-400 transition-colors">Legislação MROSC (Lei 13.019/2014)</a></li>
              <li><a href="#" className="hover:text-sky-400 transition-colors">Ouvidoria Municipal</a></li>
            </ul>
          </div>
          <div>
             <h4 className="text-white font-bold mb-4 uppercase text-xs tracking-wider">Dados Abertos</h4>
             <p className="opacity-80 mb-4">
               Os dados aqui apresentados são atualizados periodicamente pelos gestores das parcerias.
             </p>
             <button className="flex items-center gap-2 text-sky-400 hover:text-sky-300 font-bold transition-colors">
               <ExternalLink size={16} /> API de Dados (Em breve)
             </button>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 md:px-8 mt-12 pt-8 border-t border-slate-800 text-center text-xs opacity-50">
           &copy; {new Date().getFullYear()} Nexos Tecnologia Pública. Todos os direitos reservados.
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;