import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

const getEnvVar = (key: string): string => {
  const env = (window as any).process?.env || {};
  if (env[key]) return env[key];

  const metaEnv = (import.meta as any).env || {};
  if (metaEnv[key]) return metaEnv[key];

  const genericKey = key.replace('VITE_', '');
  if (env[genericKey]) return env[genericKey];
  if (metaEnv[genericKey]) return metaEnv[genericKey];

  return '';
};

const supabaseUrl = getEnvVar('VITE_SUPABASE_URL');
const supabaseAnonKey = getEnvVar('VITE_SUPABASE_ANON_KEY');

export const isSupabaseReady = 
  supabaseUrl && 
  supabaseUrl !== '' && 
  !supabaseUrl.includes('placeholder') &&
  supabaseAnonKey && 
  supabaseAnonKey !== '';

// Criamos o cliente apenas se estiver configurado, ou usamos um mock seguro
export const supabase = createClient<Database>(
  isSupabaseReady ? supabaseUrl : 'https://placeholder.supabase.co',
  isSupabaseReady ? supabaseAnonKey : 'placeholder',
  {
    auth: {
      autoRefreshToken: isSupabaseReady,
      persistSession: true,
      detectSessionInUrl: isSupabaseReady,
      storage: localStorage,
      storageKey: 'nexos-auth-session',
    },
  }
);

export default supabase;