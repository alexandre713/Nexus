
import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseReady } from '../lib/supabase';
import type { Database, Tables, InsertTables, UpdateTables } from '../lib/database.types';

export interface SaveResult {
  success: boolean;
  wasTruncated: boolean;
  originalCount: number;
  savedCount: number;
  errorMessage?: string;
}

const getLocalData = <T>(key: string): T[] => {
  try {
    const data = localStorage.getItem(`nexos_db_${key}`);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

/**
 * Salva dados no LocalStorage tratando erros de cota (5MB).
 * Fornece feedback detalhado via interface SaveResult.
 */
export const safeSaveToLocalStorage = <T>(key: string, data: T[]): SaveResult => {
  const originalCount = data.length;
  try {
    const jsonString = JSON.stringify(data);
    localStorage.setItem(`nexos_db_${key}`, jsonString);
    return {
      success: true,
      wasTruncated: false,
      originalCount,
      savedCount: originalCount
    };
  } catch (e: any) {
    if (e.name === 'QuotaExceededError' || e.code === 22) {
      const payloadSize = JSON.stringify(data).length;
      const sizeKB = (payloadSize / 1024).toFixed(2);
      
      console.warn(`[LocalStorage] Cota excedida ao salvar ${key} (${sizeKB} KB). Iniciando limpeza de emergência...`);
      
      // Tenta remover chaves de sistema menos críticas para abrir espaço
      const disposableKeys = ['activeOscId', 'activeProjectId', 'theme'];
      disposableKeys.forEach(k => localStorage.removeItem(k));

      try {
        // Segunda tentativa após limpeza
        localStorage.setItem(`nexos_db_${key}`, JSON.stringify(data));
        return {
          success: true,
          wasTruncated: false,
          originalCount,
          savedCount: originalCount
        };
      } catch (innerE) {
        console.error(`[LocalStorage] Falha crítica: Dados de ${key} muito grandes para o navegador (${sizeKB} KB).`);
        try {
            // Estratégia final: Salva apenas os 1500 registros mais recentes
            const truncated = data.slice(0, 1500);
            const savedCount = truncated.length;
            localStorage.setItem(`nexos_db_${key}`, JSON.stringify(truncated));
            
            return {
              success: true,
              wasTruncated: true,
              originalCount,
              savedCount,
              errorMessage: `Limite de cota atingido (${sizeKB} KB). Os dados foram truncados para os 1500 registros mais recentes para evitar perda total de persistência.`
            };
        } catch (f) {
            return {
              success: false,
              wasTruncated: false,
              originalCount,
              savedCount: 0,
              errorMessage: 'Não foi possível salvar os dados mesmo após o truncamento de emergência.'
            };
        }
      }
    }
    return {
      success: false,
      wasTruncated: false,
      originalCount,
      savedCount: 0,
      errorMessage: e.message || 'Erro desconhecido ao salvar no LocalStorage.'
    };
  }
};

export function useSupabaseTable<T extends keyof Database['public']['Tables']>(tableName: T) {
  const [data, setData] = useState<Tables<T>[]>(() => getLocalData<Tables<T>>(tableName));
  const [loading, setLoading] = useState<boolean>(true);

  const fetchData = useCallback(async (): Promise<void> => {
    if (!isSupabaseReady) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data: result, error: fetchError } = await supabase
        .from(tableName)
        .select('*')
        .order('created_at', { ascending: false });

      if (!fetchError && result) {
        setData(result);
        safeSaveToLocalStorage(tableName, result);
      }
    } catch (err) {} finally {
      setLoading(false);
    }
  }, [tableName]);

  const insert = useCallback(async (item: InsertTables<T>): Promise<Tables<T> | null> => {
    const itemWithId = {
        ...item,
        id: (item as any).id || crypto.randomUUID(),
        created_at: (item as any).created_at || new Date().toISOString(),
        updated_at: (item as any).updated_at || new Date().toISOString()
    };

    if (isSupabaseReady) {
      try {
        const { data: result, error } = await supabase.from(tableName).upsert(itemWithId).select().single();
        if (!error && result) {
          setData(prev => {
            const updated = [result, ...prev.filter(i => (i as any).id !== (result as any).id)];
            safeSaveToLocalStorage(tableName, updated);
            return updated;
          });
          return result;
        }
      } catch (e) {}
    }

    const newItem = itemWithId as Tables<T>;
    setData(prev => {
      const updated = [newItem, ...prev.filter(i => (i as any).id !== (newItem as any).id)];
      safeSaveToLocalStorage(tableName, updated);
      return updated;
    });
    return newItem;
  }, [tableName]);

  const update = useCallback(async (id: string, updates: UpdateTables<T>): Promise<Tables<T> | null> => {
    const { id: _, created_at: __, ...payload } = updates as any;
    payload.updated_at = new Date().toISOString();

    if (isSupabaseReady) {
      try {
        const { data: result, error } = await supabase.from(tableName).update(payload).eq('id', id).select().single();
        if (!error && result) {
          setData(prev => {
            const updated = prev.map(item => (item as any).id === id ? result : item);
            safeSaveToLocalStorage(tableName, updated);
            return updated;
          });
          return result;
        }
      } catch (e) {}
    }

    let localResult: Tables<T> | null = null;
    setData(prev => {
      const updated = prev.map(item => {
        if ((item as any).id === id) {
          localResult = { ...item, ...payload } as Tables<T>;
          return localResult;
        }
        return item;
      });
      safeSaveToLocalStorage(tableName, updated);
      return updated;
    });
    return localResult;
  }, [tableName]);

  const remove = useCallback(async (id: string): Promise<boolean> => {
    if (isSupabaseReady) {
      try { await supabase.from(tableName).delete().eq('id', id); } catch (e) {}
    }
    setData(prev => {
      const updated = prev.filter(item => (item as any).id !== id);
      safeSaveToLocalStorage(tableName, updated);
      return updated;
    });
    return true;
  }, [tableName]);

  const removeBatch = useCallback(async (ids: string[]): Promise<boolean> => {
    if (ids.length === 0) return true;
    if (isSupabaseReady) {
      try { await supabase.from(tableName).delete().in('id', ids); } catch (e) {}
    }
    setData(prev => {
      const updated = prev.filter(item => !ids.includes((item as any).id));
      safeSaveToLocalStorage(tableName, updated);
      return updated;
    });
    return true;
  }, [tableName]);

  const upsertBatch = useCallback(async (items: InsertTables<T>[]): Promise<Tables<T>[] | null> => {
    if (!items || items.length === 0) return [];
    
    const itemsWithIds = items.map(item => ({
        ...item,
        id: (item as any).id || crypto.randomUUID(),
        created_at: (item as any).created_at || new Date().toISOString(),
        updated_at: (item as any).updated_at || new Date().toISOString()
    }));
    
    if (isSupabaseReady) {
      try {
        const { data: result, error } = await supabase.from(tableName).upsert(itemsWithIds).select();
        if (!error && result) {
          setData(prev => {
            const resIds = new Set(result.map(r => (r as any).id));
            const merged = [...result, ...prev.filter(p => !resIds.has((p as any).id))];
            safeSaveToLocalStorage(tableName, merged);
            return merged;
          });
          return result;
        }
      } catch (e) {}
    }

    const newItems = itemsWithIds as unknown as Tables<T>[];
    setData(prev => {
      const resIds = new Set(newItems.map(r => (r as any).id));
      const merged = [...newItems, ...prev.filter(p => !resIds.has((p as any).id))];
      safeSaveToLocalStorage(tableName, merged);
      return merged;
    });
    return newItems;
  }, [tableName]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return { data, loading, refetch: fetchData, insert, update, remove, removeBatch, insertBatch: upsertBatch };
}

export function useSystemSettings() {
  const [settings, setSettings] = useState<any>(() => {
    const local = localStorage.getItem('nexos_db_system_settings');
    try { return local ? JSON.parse(local) : null; } catch { return null; }
  });

  const fetchSettings = useCallback(async (): Promise<void> => {
    if (!isSupabaseReady) return;
    try {
      const { data, error } = await supabase.from('system_settings').select('*').single();
      if (!error && data) {
        setSettings(data);
        localStorage.setItem('nexos_db_system_settings', JSON.stringify(data));
      }
    } catch (e) {}
  }, []);

  const updateSettings = async (updates: any): Promise<void> => {
    setSettings(updates);
    localStorage.setItem('nexos_db_system_settings', JSON.stringify(updates));
    if (isSupabaseReady) {
      try {
        await supabase.from('system_settings').upsert({
          ...updates,
          id: updates.id || 'default-settings',
          updated_at: new Date().toISOString()
        });
      } catch (e) {}
    }
  };

  useEffect(() => { fetchSettings(); }, [fetchSettings]);
  return { settings, updateSettings, refetch: fetchSettings };
}

export const useOscs = () => useSupabaseTable('oscs');
export const useProjects = () => useSupabaseTable('projects');
export const useReceitas = () => useSupabaseTable('receitas');
export const useDespesas = () => useSupabaseTable('despesas');
export const useDadosMensais = () => useSupabaseTable('dados_mensais');
export const useImportTemplates = () => useSupabaseTable('import_templates');
