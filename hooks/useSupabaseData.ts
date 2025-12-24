
import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseReady } from '../lib/supabase';
import type { Database, Tables, InsertTables, UpdateTables } from '../lib/database.types';

// --- LocalStorage Helpers ---
const getLocalData = (key: string) => {
  try {
    const data = localStorage.getItem(`nexos_db_${key}`);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

const setLocalData = (key: string, data: any) => {
  try {
    localStorage.setItem(`nexos_db_${key}`, JSON.stringify(data));
  } catch (e) {
    console.warn(`Nexos: Limite de cache local atingido para [${key}].`);
    localStorage.removeItem(`nexos_db_${key}`);
  }
};

/**
 * Hook genérico resiliente que alterna entre Supabase e LocalStorage.
 */
export function useSupabaseTable<T extends keyof Database['public']['Tables']>(
  tableName: T
) {
  const [data, setData] = useState<Tables<T>[]>(() => getLocalData(tableName));
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!isSupabaseReady) {
      setData(getLocalData(tableName));
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data: result, error: fetchError } = await supabase
        .from(tableName)
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      
      const finalResult = result || [];
      setData(finalResult);
      setLocalData(tableName, finalResult);
    } catch (err: any) {
      console.warn(`Nexos [${tableName}]: Erro ao buscar. Usando cache local.`);
      setData(getLocalData(tableName));
    } finally {
      setLoading(false);
    }
  }, [tableName]);

  const insert = useCallback(async (item: InsertTables<T>) => {
    if (isSupabaseReady) {
      try {
        const { data: result, error: insertError } = await supabase
          .from(tableName)
          .upsert(item)
          .select()
          .single();
        
        if (!insertError && result) {
          setData(prev => [result, ...prev.filter(i => (i as any).id !== (result as any).id)]);
          return result;
        }
      } catch (e) {}
    }

    const newItem = { ...item, id: (item as any).id || crypto.randomUUID(), created_at: new Date().toISOString() } as Tables<T>;
    const updated = [newItem, ...data.filter(i => (i as any).id !== (newItem as any).id)];
    setData(updated);
    setLocalData(tableName, updated);
    return newItem;
  }, [tableName, data]);

  const update = useCallback(async (id: string, updates: UpdateTables<T>) => {
    if (isSupabaseReady) {
      try {
        const { data: result, error: updateError } = await supabase
          .from(tableName)
          .update(updates)
          .eq('id', id)
          .select()
          .single();
        
        if (!updateError && result) {
          setData(prev => prev.map(item => (item as any).id === id ? result : item));
          return result;
        }
      } catch (e) {}
    }

    const updated = data.map(item => (item as any).id === id ? { ...item, ...updates } : item);
    setData(updated);
    setLocalData(tableName, updated);
    return updated.find(i => (i as any).id === id) || null;
  }, [tableName, data]);

  const remove = useCallback(async (id: string) => {
    if (isSupabaseReady) {
      try {
        await supabase.from(tableName).delete().eq('id', id);
      } catch (e) {}
    }

    const updated = data.filter(item => (item as any).id !== id);
    setData(updated);
    setLocalData(tableName, updated);
    return true;
  }, [tableName, data]);

  const upsertBatch = useCallback(async (items: InsertTables<T>[]) => {
    if (!items || items.length === 0) return [];
    if (isSupabaseReady) {
      const chunkSize = 100;
      const results = [];
      for (let i = 0; i < items.length; i += chunkSize) {
        const chunk = items.slice(i, i + chunkSize);
        const { data: result, error } = await supabase.from(tableName).upsert(chunk).select();
        if (error) throw error;
        if (result) results.push(...result);
      }
      return results;
    }
    setData(items as any);
    setLocalData(tableName, items);
    return items;
  }, [tableName]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return { data, loading, refetch: fetchData, insert, update, remove, insertBatch: upsertBatch };
}

// --- Especialização para System Settings ---
// Necessário porque o banco é flat (colunas) e o app é nested (objetos)
export function useSystemSettings() {
  const [settings, setSettings] = useState<any>(() => {
    const local = localStorage.getItem('nexos_db_system_settings');
    return local ? JSON.parse(local) : null;
  });

  const transformFromDb = (dbRow: Tables<'system_settings'>) => ({
    municipio: {
      nome: dbRow.municipio_nome,
      cnpj: dbRow.municipio_cnpj,
      uf: dbRow.municipio_uf,
      endereco: dbRow.municipio_endereco,
      brasaoUrl: dbRow.municipio_brasao_url
    },
    admin: {
      nome: dbRow.admin_nome,
      cargo: dbRow.admin_cargo,
      email: dbRow.admin_email,
      departamento: dbRow.admin_departamento
    },
    id: dbRow.id
  });

  const transformToDb = (appData: any): UpdateTables<'system_settings'> => ({
    municipio_nome: appData.municipio?.nome || '',
    municipio_cnpj: appData.municipio?.cnpj || '',
    municipio_uf: appData.municipio?.uf || '',
    municipio_endereco: appData.municipio?.endereco || '',
    municipio_brasao_url: appData.municipio?.brasaoUrl || '',
    admin_nome: appData.admin?.nome || '',
    admin_cargo: appData.admin?.cargo || '',
    admin_email: appData.admin?.email || '',
    admin_departamento: appData.admin?.departamento || '',
    updated_at: new Date().toISOString()
  });

  const fetchSettings = useCallback(async () => {
    if (!isSupabaseReady) return;
    try {
      const { data, error } = await supabase.from('system_settings').select('*').single();
      if (!error && data) {
        const transformed = transformFromDb(data);
        setSettings(transformed);
        localStorage.setItem('nexos_db_system_settings', JSON.stringify(transformed));
      }
    } catch (e) {}
  }, []);

  const updateSettings = async (updates: any) => {
    const dbPayload = transformToDb(updates);
    if (isSupabaseReady) {
      try {
        const { data, error } = await supabase.from('system_settings').upsert({ id: settings?.id, ...dbPayload }).select().single();
        if (!error && data) {
          const transformed = transformFromDb(data);
          setSettings(transformed);
          localStorage.setItem('nexos_db_system_settings', JSON.stringify(transformed));
        }
      } catch (e) {}
    } else {
      setSettings(updates);
      localStorage.setItem('nexos_db_system_settings', JSON.stringify(updates));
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
