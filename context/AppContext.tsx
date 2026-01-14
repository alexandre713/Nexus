import React, { createContext, useContext, useState, useMemo, ReactNode, useEffect, useCallback } from 'react';
import { 
  useOscs, 
  useProjects, 
  useReceitas, 
  useDespesas, 
  useDadosMensais,
  useImportTemplates,
  useSystemSettings,
  safeSaveToLocalStorage
} from '../hooks/useSupabaseData';
import { supabase, isSupabaseReady } from '../lib/supabase';
import { roundFinancial } from '../utils/formatters';
import type { Tables, InsertTables, UpdateTables } from '../lib/database.types';
import { NormalizedBackupData } from '../types';

export interface SystemSettings {
  municipio: {
    nome: string;
    cnpj: string;
    uf: string;
    endereco?: string;
    brasaoUrl?: string;
  };
  admin: {
    nome: string;
    cargo: string;
    email: string;
    departamento?: string;
  };
  id?: string;
}

const normalizeKeys = (obj: unknown): any => {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(normalizeKeys);

  const mapping: Record<string, string> = {
    'oscId': 'osc_id',
    'idOsc': 'osc_id',
    'projectId': 'project_id',
    'idProjeto': 'project_id',
    'projetoId': 'project_id',
    'id_projeto': 'project_id',
    'razao_social': 'razao_social',
    'responsavelCpf': 'responsavel_cpf',
    'responsavelTecnico': 'responsavel_tecnico',
    'avatarUrl': 'avatar_url',
    'numeroAjuste': 'numero_ajuste',
    'tipoConcessao': 'tipo_concessao',
    'orgaoConcessor': 'orgao_concessor',
    'leiAutorizadora': 'lei_autorizadora',
    'vigenciaInicio': 'vigencia_inicio',
    'vigenciaFim': 'vigencia_fim',
    'objetoParceria': 'objeto_parceria',
    'saldoAnoAnterior': 'saldo_ano_anterior',
    'saldoGlosasAnoAnterior': 'saldo_glosas_ano_anterior',
    'dataCredito': 'data_credito',
    'numeroEmpenho': 'numero_empenho',
    'origemArquivo': 'origem_arquivo',
    'dataPagamento': 'data_pagamento',
    'tipoDocumento': 'tipo_documento',
    'numeroDocumento': 'numero_documento',
    'statusGlosa': 'status_glosa',
    'glosaTipo': 'glosa_tipo',
    'glosaValor': 'glosa_valor',
    'devolucaoValor': 'devolucao_valor',
    'observacaoGlosa': 'observacao_glosa',
    'mesAno': 'mes_ano',
    'rendimentosFinanceiros': 'rendimentos_financeiros'
  };

  const inputObj = obj as Record<string, unknown>;
  const newObj: Record<string, unknown> = {};
  
  for (const key in inputObj) {
    const newKey = mapping[key] || key;
    let value = inputObj[key];

    if (typeof value === 'string' && (newKey.includes('data_') || newKey.includes('vigencia_'))) {
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
          const [d, m, y] = value.split('/');
          value = `${y}-${m}-${d}`;
        } else if (value.includes('T')) {
          value = value.split('T')[0];
        }
    }

    if (typeof value === 'number' && !['id', 'cnpj', 'cpf', 'telefone'].some(k => newKey.includes(k))) {
      value = roundFinancial(value);
    }

    if (typeof value === 'object' && value !== null && !['municipio', 'admin'].includes(newKey)) {
      newObj[newKey] = normalizeKeys(value);
    } else {
      newObj[newKey] = value;
    }
  }
  return newObj;
};

export type OscData = Tables<'oscs'>;
export type ProjectData = Tables<'projects'>;
export type Receita = Tables<'receitas'>;
export type Despesa = Tables<'despesas'>;
export type DadosMensais = Tables<'dados_mensais'>;
export type ImportTemplate = Tables<'import_templates'>;

interface AppContextData {
  oscs: OscData[];
  projects: ProjectData[];
  receitas: Receita[];
  despesas: Despesa[];
  dadosMensais: DadosMensais[];
  importTemplates: ImportTemplate[];
  systemSettings: SystemSettings | null;
  isLoading: boolean;
  isRestoring: boolean;
  activeOscId: string | null;
  activeProjectId: string | null;
  currentOsc: OscData | null;
  currentProject: ProjectData | null;
  oscProjects: ProjectData[];
  oscReceitas: Receita[];
  oscDespesas: Despesa[];
  oscDadosMensais: DadosMensais[];
  projectReceitas: Receita[];
  projectDespesas: Despesa[];
  projectDadosMensais: DadosMensais[];
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  setActiveOscId: (id: string | null) => void;
  setActiveProjectId: (id: string | null) => void;
  addOsc: (osc: InsertTables<'oscs'>) => Promise<OscData | null>;
  updateOsc: (id: string, updates: UpdateTables<'oscs'>) => Promise<OscData | null>;
  removeOsc: (id: string) => Promise<boolean>;
  addProject: (project: InsertTables<'projects'>) => Promise<ProjectData | null>;
  updateProject: (id: string, updates: UpdateTables<'projects'>) => Promise<ProjectData | null>;
  removeProject: (id: string) => Promise<boolean>;
  addReceita: (receita: InsertTables<'receitas'>) => Promise<Receita | null>;
  addReceitasBatch: (receitas: InsertTables<'receitas'>[]) => Promise<Receita[] | null>;
  updateReceita: (id: string, updates: UpdateTables<'receitas'>) => Promise<Receita | null>;
  removeReceita: (id: string) => Promise<boolean>;
  removeReceitasBatch: (ids: string[]) => Promise<boolean>;
  addDespesa: (despesa: InsertTables<'despesas'>) => Promise<Despesa | null>;
  addDespesasBatch: (despesas: InsertTables<'despesas'>[]) => Promise<Despesa[] | null>;
  updateDespesa: (id: string, updates: UpdateTables<'despesas'>) => Promise<Despesa | null>;
  removeDespesa: (id: string) => Promise<boolean>;
  removeDespesasBatch: (ids: string[]) => Promise<boolean>;
  updateDadosMensais: (dados: InsertTables<'dados_mensais'>) => Promise<DadosMensais | null>;
  removeDadosMensais: (id: string) => Promise<boolean>;
  addImportTemplate: (template: InsertTables<'import_templates'>) => Promise<ImportTemplate | null>;
  removeImportTemplate: (id: string) => Promise<boolean>;
  updateSystemSettings: (updates: SystemSettings) => Promise<void>;
  downloadBackup: () => void;
  validateBackup: (file: File) => Promise<NormalizedBackupData>;
  applyRestore: (data: NormalizedBackupData, onProgress?: (msg: string) => void) => Promise<void>;
  resetAllData: (includeCloud?: boolean) => Promise<void>;
  refetchAll: () => Promise<void>;
}

const AppContext = createContext<AppContextData>({} as AppContextData);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const oscsHook = useOscs();
  const projectsHook = useProjects();
  const receitasHook = useReceitas();
  const despesasHook = useDespesas();
  const dadosMensaisHook = useDadosMensais();
  const templatesHook = useImportTemplates();
  const settingsHook = useSystemSettings();
  
  const [activeOscId, setActiveOscIdState] = useState<string | null>(() => localStorage.getItem('activeOscId'));
  const [activeProjectId, setActiveProjectIdState] = useState<string | null>(() => localStorage.getItem('activeProjectId'));
  const [isRestoring, setIsRestoring] = useState<boolean>(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('theme');
    return (saved === 'dark' || saved === 'light') ? saved : 'dark';
  });

  useEffect(() => {
    const DEFAULT_REC_ID = 'tpl-default-receitas';
    const DEFAULT_DESP_ID = 'tpl-default-despesas';

    if (!templatesHook.loading) {
      const hasRec = templatesHook.data.some(t => t.id === DEFAULT_REC_ID || t.name === "Nexos Padrão (Receitas)");
      const hasDesp = templatesHook.data.some(t => t.id === DEFAULT_DESP_ID || t.name === "Nexos Padrão (Despesas)");

      if (!hasRec || !hasDesp) {
        if (!hasRec) {
          templatesHook.insert({
            id: DEFAULT_REC_ID,
            name: "Nexos Padrão (Receitas)",
            type: "receitas",
            mapping: { data_credito: "data_credito", numero_empenho: "numero_empenho", descricao: "descricao", valor: "valor", fonte: "fonte" }
          });
        }
        if (!hasDesp) {
          templatesHook.insert({
            id: DEFAULT_DESP_ID,
            name: "Nexos Padrão (Despesas)",
            type: "despesas",
            mapping: { data_pagamento: "data_pagamento", credor: "credor", valor: "valor", categoria: "categoria", tipo_documento: "tipo_documento", numero_documento: "numero_documento", fonte: "fonte" }
          });
        }
      }
    }
  }, [templatesHook.loading, templatesHook.data, templatesHook]);

  const setActiveOscId = useCallback((id: string | null): void => {
    setActiveOscIdState(id);
    if (id) localStorage.setItem('activeOscId', id);
    else localStorage.removeItem('activeOscId');
  }, []);

  const setActiveProjectId = useCallback((id: string | null): void => {
    setActiveProjectIdState(id);
    if (id) localStorage.setItem('activeProjectId', id);
    else localStorage.removeItem('activeProjectId');
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = useCallback((): void => setTheme(prev => prev === 'dark' ? 'light' : 'dark'), []);

  const isLoading = oscsHook.loading || projectsHook.loading;

  const currentOsc = useMemo(() => 
    oscsHook.data.find(o => o.id === activeOscId) || null, 
    [oscsHook.data, activeOscId]
  );
  
  const currentProject = useMemo(() => 
    projectsHook.data.find(p => p.id === activeProjectId) || null, 
    [projectsHook.data, activeProjectId]
  );

  const oscProjects = useMemo(() => 
    projectsHook.data.filter(p => p.osc_id === activeOscId),
    [projectsHook.data, activeOscId]
  );
  
  const oscReceitas = useMemo(() => 
    receitasHook.data.filter(r => r.osc_id === activeOscId),
    [receitasHook.data, activeOscId]
  );
  
  const oscDespesas = useMemo(() => 
    despesasHook.data.filter(d => d.osc_id === activeOscId),
    [despesasHook.data, activeOscId]
  );
  
  const oscDadosMensais = useMemo(() => 
    dadosMensaisHook.data.filter(d => d.osc_id === activeOscId),
    [dadosMensaisHook.data, activeOscId]
  );

  const projectReceitas = useMemo(() => 
    receitasHook.data.filter(r => r.project_id === activeProjectId),
    [receitasHook.data, activeProjectId]
  );
  
  const projectDespesas = useMemo(() => 
    despesasHook.data.filter(d => d.project_id === activeProjectId),
    [despesasHook.data, activeProjectId]
  );
  
  const projectDadosMensais = useMemo(() => 
    dadosMensaisHook.data.filter(d => d.project_id === activeProjectId),
    [dadosMensaisHook.data, activeProjectId]
  );

  const refetchAll = useCallback(async (): Promise<void> => {
    await Promise.all([
      oscsHook.refetch(),
      projectsHook.refetch(),
      receitasHook.refetch(),
      despesasHook.refetch(),
      dadosMensaisHook.refetch(),
      templatesHook.refetch(),
      settingsHook.refetch()
    ]);
  }, [oscsHook, projectsHook, receitasHook, despesasHook, dadosMensaisHook, templatesHook, settingsHook]);

  const downloadBackup = useCallback((): void => {
    const fullData = {
      oscs: oscsHook.data,
      projects: projectsHook.data,
      receitas: receitasHook.data,
      despesas: despesasHook.data,
      dados_mensais: dadosMensaisHook.data,
      import_templates: templatesHook.data,
      system_settings: settingsHook.settings,
      version: "2.9",
      exported_at: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(fullData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup_nexos_v29_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [oscsHook.data, projectsHook.data, receitasHook.data, despesasHook.data, dadosMensaisHook.data, templatesHook.data, settingsHook.settings]);

  const validateBackup = (file: File): Promise<NormalizedBackupData> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const json = JSON.parse(e.target?.result as string);
          if (!json.oscs && !json.projects) {
             reject(new Error("O arquivo não contém dados reconhecíveis."));
             return;
          }
          resolve(json as NormalizedBackupData);
        } catch (err) {
          reject(new Error("Arquivo JSON inválido."));
        }
      };
      reader.readAsText(file);
    });
  };

  /**
   * Restaura o banco de dados completo.
   */
  const applyRestore = async (data: NormalizedBackupData, onProgress?: (msg: string) => void): Promise<void> => {
    const TIMEOUT_MS = 30000;
    
    try {
      setIsRestoring(true);
      onProgress?.("Inicializando motor de restauração segura...");
      
      localStorage.removeItem('activeOscId');
      localStorage.removeItem('activeProjectId');
      setActiveOscIdState(null);
      setActiveProjectIdState(null);
      
      const normalizedData = normalizeKeys(data) as NormalizedBackupData;
      const tableOrder = ['system_settings', 'oscs', 'projects', 'receitas', 'despesas', 'dados_mensais'] as const;
      
      for (const key of tableOrder) {
        const items = normalizedData[key === 'dados_mensais' ? 'dados_mensais' : key];
        if (items) {
          const tableName = key === 'system_settings' ? 'system_settings' : key;
          onProgress?.(`Persistindo ${tableName} no dispositivo...`);
          const result = safeSaveToLocalStorage(tableName, Array.isArray(items) ? items : [items]);
          if (result.wasTruncated) {
            onProgress?.(`Aviso: Tabela ${tableName} foi truncada devido ao limite do navegador.`);
          }
        }
      }

      if (isSupabaseReady) {
        onProgress?.("Conectando ao Supabase para sincronização cloud...");
        
        const syncTasks: { name: string; promise: Promise<any> }[] = [];
        if (normalizedData.system_settings) syncTasks.push({ name: 'Configurações', promise: settingsHook.updateSettings(normalizedData.system_settings) });
        if (normalizedData.oscs?.length) syncTasks.push({ name: 'OSCs', promise: oscsHook.insertBatch(normalizedData.oscs) });
        if (normalizedData.projects?.length) syncTasks.push({ name: 'Projetos', promise: projectsHook.insertBatch(normalizedData.projects) });
        if (normalizedData.receitas?.length) syncTasks.push({ name: 'Receitas', promise: receitasHook.insertBatch(normalizedData.receitas) });
        if (normalizedData.despesas?.length) syncTasks.push({ name: 'Despesas', promise: despesasHook.insertBatch(normalizedData.despesas) });
        if (normalizedData.dados_mensais?.length) syncTasks.push({ name: 'Rendimentos', promise: dadosMensaisHook.insertBatch(normalizedData.dados_mensais) });

        if (syncTasks.length > 0) {
          const total = syncTasks.length;
          let completed = 0;
          const errors: string[] = [];

          const monitoredPromises = syncTasks.map(task => 
            task.promise
              .then(res => {
                completed++;
                onProgress?.(`Sincronizando ${task.name}... ${completed}/${total}`);
                return res;
              })
              .catch(err => {
                completed++;
                const errorMsg = `Falha em ${task.name}: ${err.message || 'Erro de rede'}`;
                errors.push(errorMsg);
                onProgress?.(errorMsg);
                throw err;
              })
          );

          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error("Tempo limite de 30s excedido na sincronização cloud.")), TIMEOUT_MS)
          );

          try {
            await Promise.race([
              Promise.allSettled(monitoredPromises),
              timeoutPromise
            ]);

            if (errors.length > 0) {
              onProgress?.(`Aviso: Sincronização finalizada com ${errors.length} falhas parciais. Dando prioridade aos dados locais...`);
              await new Promise(r => setTimeout(r, 3000));
            } else {
              onProgress?.("Sincronização 100% íntegra. Preparando reinicialização...");
              await new Promise(r => setTimeout(r, 1000));
            }
          } catch (raceError: any) {
            onProgress?.(`Aviso: ${raceError.message} Operação continuará localmente.`);
            await new Promise(r => setTimeout(r, 2000));
          }
        }
      }

      onProgress?.("Restauração finalizada com sucesso! Reiniciando aplicação...");
      setTimeout(() => { window.location.reload(); }, 800);
      
    } catch (err: any) {
      console.error("Critical Restore Error:", err);
      setIsRestoring(false);
      onProgress?.(`Erro Fatal: ${err.message || 'Falha desconhecida na restauração'}`);
      throw err;
    }
  };

  const resetAllData = useCallback(async (includeCloud: boolean = false): Promise<void> => {
    if (includeCloud && isSupabaseReady) {
      try {
        const tablesToClear = ['despesas', 'receitas', 'dados_mensais', 'projects', 'oscs', 'import_templates', 'system_settings'];
        for (const table of tablesToClear) {
           await supabase.from(table).delete().neq('id', '00000000-0000-0000-0000-000000000000');
        }
      } catch (e) {
        console.error("Critical: Falha ao limpar dados do Supabase.", e);
      }
    }

    const keys = [
      'nexos_db_oscs', 'nexos_db_projects', 'nexos_db_receitas', 
      'nexos_db_despesas', 'nexos_db_dados_mensais', 
      'nexos_db_import_templates', 'nexos_db_system_settings',
      'activeOscId', 'activeProjectId'
    ];
    keys.forEach(k => localStorage.removeItem(k));
    window.location.reload();
  }, []);

  return (
    <AppContext.Provider value={{
      oscs: oscsHook.data,
      projects: projectsHook.data,
      receitas: receitasHook.data,
      despesas: despesasHook.data,
      dadosMensais: dadosMensaisHook.data,
      importTemplates: templatesHook.data,
      systemSettings: settingsHook.settings,
      isLoading,
      isRestoring,
      activeOscId,
      activeProjectId,
      currentOsc,
      currentProject,
      oscProjects,
      oscReceitas,
      oscDespesas,
      oscDadosMensais,
      projectReceitas,
      projectDespesas,
      projectDadosMensais,
      theme,
      toggleTheme,
      setActiveOscId,
      setActiveProjectId,
      addOsc: oscsHook.insert,
      updateOsc: oscsHook.update,
      removeOsc: oscsHook.remove,
      addProject: projectsHook.insert,
      updateProject: projectsHook.update,
      removeProject: projectsHook.remove,
      addReceita: receitasHook.insert,
      addReceitasBatch: receitasHook.insertBatch,
      updateReceita: receitasHook.update,
      removeReceita: receitasHook.remove,
      removeReceitasBatch: receitasHook.removeBatch,
      addDespesa: despesasHook.insert,
      addDespesasBatch: despesasHook.insertBatch,
      updateDespesa: despesasHook.update,
      removeDespesa: despesasHook.remove,
      removeDespesasBatch: despesasHook.removeBatch,
      updateDadosMensais: dadosMensaisHook.insert,
      removeDadosMensais: dadosMensaisHook.remove,
      addImportTemplate: templatesHook.insert,
      removeImportTemplate: templatesHook.remove,
      updateSystemSettings: settingsHook.updateSettings,
      downloadBackup,
      validateBackup,
      applyRestore,
      resetAllData,
      refetchAll
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = (): AppContextData => useContext(AppContext);
