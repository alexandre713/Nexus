
import React, { useState, useEffect } from 'react';
import { useAppContext, SystemSettings } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { Settings, Save, Building2, UserCog, MapPin, Mail, Hash, Briefcase, Globe, Search, Loader2 } from 'lucide-react';
import { formatCNPJ } from '../utils/formatters';

const AdminSettings: React.FC = () => {
  const { systemSettings, updateSystemSettings } = useAppContext();
  const { addToast } = useToast();
  const [isLoadingCnpj, setIsLoadingCnpj] = useState(false);
  
  const [formData, setFormData] = useState<SystemSettings>({
    municipio: { nome: '', cnpj: '', uf: '' },
    admin: { nome: '', cargo: '', email: '' }
  });

  useEffect(() => {
    if (systemSettings && !Array.isArray(systemSettings)) {
        setFormData({
            municipio: systemSettings.municipio || { nome: '', cnpj: '', uf: '' },
            admin: systemSettings.admin || { nome: '', cargo: '', email: '' }
        });
    }
  }, [systemSettings]);

  const handleCnpjSearch = async () => {
    const cnpj = formData.municipio?.cnpj?.replace(/[^\d]/g, '');
    if (!cnpj || cnpj.length !== 14) {
      addToast('Digite um CNPJ válido com 14 dígitos', 'warning');
      return;
    }

    setIsLoadingCnpj(true);
    try {
      const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`);
      if (!response.ok) throw new Error();
      const data = await response.json();
      
      setFormData(prev => ({
        ...prev,
        municipio: {
          ...prev.municipio,
          nome: data.razao_social,
          cnpj: formatCNPJ(cnpj),
          endereco: `${data.logradouro}, ${data.numero} - ${data.bairro}, ${data.municipio}/${data.uf}`,
          uf: data.uf
        }
      }));
      addToast('Dados do município localizados!', 'success');
    } catch (error) {
      addToast('Erro ao buscar CNPJ ou não encontrado', 'error');
    } finally {
      setIsLoadingCnpj(false);
    }
  };

  const handleSave = () => {
    if (!formData?.municipio?.nome || !formData?.municipio?.cnpj) {
        addToast('Preencha os dados obrigatórios do município.', 'warning');
        return;
    }
    updateSystemSettings(formData);
    addToast('Configurações salvas com sucesso!', 'success');
  };

  const handleInputChange = (section: 'municipio' | 'admin', field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12 max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
            <Settings className="text-sky-500" />
            Configurações do Sistema
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Parâmetros do Órgão Concessor e do Administrador.</p>
        </div>
        <button onClick={handleSave} className="btn-primary">
          <Save size={20} />
          Salvar Alterações
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* Seção 1: Dados do Município */}
        <div className="card space-y-6 p-6">
           <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-white/5">
              <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500 border border-emerald-500/20">
                 <Building2 size={24} />
              </div>
              <div>
                 <h3 className="text-lg font-bold text-slate-800 dark:text-white">Dados do Município</h3>
                 <p className="text-xs text-slate-500 dark:text-slate-400">Informações para cabeçalhos de relatórios e prestação de contas.</p>
              </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 md:col-span-1">
                 <label className="form-label">CNPJ do Município</label>
                 <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
                      <Hash className="text-slate-500 group-focus-within:text-emerald-500 transition-colors" size={18} />
                    </div>
                    <input 
                      className="input-field pl-11 pr-12 font-mono" 
                      value={formData.municipio?.cnpj || ''} 
                      onChange={e => handleInputChange('municipio', 'cnpj', e.target.value)}
                      placeholder="00.000.000/0000-00"
                    />
                    <button 
                      onClick={handleCnpjSearch}
                      disabled={isLoadingCnpj}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-sky-500 hover:bg-sky-50 dark:hover:bg-sky-500/10 rounded-lg transition-colors"
                      title="Buscar CNPJ"
                    >
                      {isLoadingCnpj ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
                    </button>
                 </div>
              </div>

              <div className="space-y-2">
                 <label className="form-label">Estado (UF)</label>
                 <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
                      <MapPin className="text-slate-500 group-focus-within:text-emerald-500 transition-colors" size={18} />
                    </div>
                    <select 
                      className="input-field pl-11"
                      value={formData.municipio?.uf || ''}
                      onChange={e => handleInputChange('municipio', 'uf', e.target.value)}
                    >
                       <option value="">Selecione...</option>
                       {['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'].map(uf => (
                          <option key={uf} value={uf}>{uf}</option>
                       ))}
                    </select>
                 </div>
              </div>

              <div className="space-y-2 md:col-span-2">
                 <label className="form-label">Nome Oficial (Prefeitura / Órgão)</label>
                 <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
                      <Building2 className="text-slate-500 group-focus-within:text-emerald-500 transition-colors" size={18} />
                    </div>
                    <input 
                      className="input-field pl-11" 
                      value={formData.municipio?.nome || ''} 
                      onChange={e => handleInputChange('municipio', 'nome', e.target.value)}
                      placeholder="Ex: Prefeitura Municipal de Garça"
                    />
                 </div>
              </div>

              <div className="space-y-2 md:col-span-2">
                 <label className="form-label">Endereço Oficial</label>
                 <input 
                    className="input-field" 
                    value={formData.municipio?.endereco || ''} 
                    onChange={e => handleInputChange('municipio', 'endereco', e.target.value)}
                    placeholder="Praça da Matriz, 123 - Centro"
                 />
              </div>
              
              <div className="space-y-2 md:col-span-2">
                 <label className="form-label">URL do Brasão (Para Relatórios)</label>
                 <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
                      <Globe className="text-slate-500 group-focus-within:text-emerald-500 transition-colors" size={18} />
                    </div>
                    <input 
                      className="input-field pl-11" 
                      value={formData.municipio?.brasaoUrl || ''} 
                      onChange={e => handleInputChange('municipio', 'brasaoUrl', e.target.value)}
                      placeholder="https://exemplo.com/brasao.png"
                    />
                 </div>
              </div>
           </div>
        </div>

        {/* Seção 2: Dados do Administrador */}
        <div className="card space-y-6 p-6">
           <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-white/5">
              <div className="p-2 bg-sky-500/10 rounded-lg text-sky-500 border border-sky-500/20">
                 <UserCog size={24} />
              </div>
              <div>
                 <h3 className="text-lg font-bold text-slate-800 dark:text-white">Administrador Gestor</h3>
                 <p className="text-xs text-slate-500 dark:text-slate-400">Responsável pela validação e fiscalização das parcerias.</p>
              </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 md:col-span-2">
                 <label className="form-label">Nome Completo</label>
                 <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
                      <UserCog className="text-slate-500 group-focus-within:text-sky-500 transition-colors" size={18} />
                    </div>
                    <input 
                      className="input-field pl-11" 
                      value={formData.admin?.nome || ''} 
                      onChange={e => handleInputChange('admin', 'nome', e.target.value)}
                      placeholder="Nome do Gestor"
                    />
                 </div>
              </div>

              <div className="space-y-2">
                 <label className="form-label">Cargo / Função</label>
                 <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
                      <Briefcase className="text-slate-500 group-focus-within:text-sky-500 transition-colors" size={18} />
                    </div>
                    <input 
                      className="input-field pl-11" 
                      value={formData.admin?.cargo || ''} 
                      onChange={e => handleInputChange('admin', 'cargo', e.target.value)}
                      placeholder="Ex: Diretor de Parcerias"
                    />
                 </div>
              </div>

              <div className="space-y-2">
                 <label className="form-label">Departamento</label>
                 <input 
                    className="input-field" 
                    value={formData.admin?.departamento || ''} 
                    onChange={e => handleInputChange('admin', 'departamento', e.target.value)}
                    placeholder="Ex: Secretaria de Gestão"
                 />
              </div>

              <div className="space-y-2 md:col-span-2">
                 <label className="form-label">E-mail Institucional</label>
                 <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
                      <Mail className="text-slate-500 group-focus-within:text-sky-500 transition-colors" size={18} />
                    </div>
                    <input 
                      className="input-field pl-11" 
                      value={formData.admin?.email || ''} 
                      onChange={e => handleInputChange('admin', 'email', e.target.value)}
                      placeholder="gestor@municipio.sp.gov.br"
                    />
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
