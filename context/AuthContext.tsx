
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import type { User, Session, AuthError } from '@supabase/supabase-js';
import type { Tables } from '../lib/database.types';

type UserRole = 'admin' | 'gestor' | 'visualizador';

interface Profile extends Tables<'profiles'> {}

interface AuthContextData {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isDevMode: boolean;
  
  // Auth methods
  login: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  loginAsDev: () => void;
  signUp: (email: string, password: string, nome: string) => Promise<{ error: AuthError | null }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: AuthError | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: AuthError | null }>;
  
  // Profile methods
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  
  // Role check helpers
  isAdmin: boolean;
  isGestor: boolean;
  canEdit: boolean;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDevMode, setIsDevMode] = useState(false);

  // Fetch user profile
  const fetchProfile = async (userId: string) => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    
    setProfile(data);
  };

  // Initialize auth state
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        fetchProfile(session.user.id);
      }
      
      setIsLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          await fetchProfile(session.user.id);
        } else if (!isDevMode) {
          setProfile(null);
        }
        
        setIsLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, [isDevMode]);

  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase().trim(),
      password
    });
    return { error };
  };

  // Login de Desenvolvedor (Bypass)
  const loginAsDev = () => {
    setIsDevMode(true);
    // Injeta um perfil mockado de administrador
    setProfile({
      id: 'dev-user-id',
      email: 'dev@nexos.local',
      nome: 'Desenvolvedor Local',
      role: 'admin',
      avatar_url: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
    addToastToConsole('Modo Desenvolvedor Ativado. Sessão de bypass iniciada.');
  };

  const addToastToConsole = (msg: string) => {
    console.log(`%c NEXOS DEV %c ${msg} `, "background:#0ea5e9;color:#fff;font-weight:bold;padding:2px 4px;border-radius:4px 0 0 4px", "background:#1e293b;color:#fff;padding:2px 4px;border-radius:0 4px 4px 0");
  };

  const logout = async () => {
    if (isDevMode) {
      setIsDevMode(false);
      setProfile(null);
    } else {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setProfile(null);
  };

  const signUp = async (email: string, password: string, nome: string) => {
    const { error } = await supabase.auth.signUp({
      email: email.toLowerCase().trim(),
      password,
      options: { data: { nome } }
    });
    return { error };
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(
      email.toLowerCase().trim(),
      { redirectTo: `${window.location.origin}/reset-password` }
    );
    return { error };
  };

  const updatePassword = async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return { error };
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (isDevMode) {
        setProfile(prev => prev ? { ...prev, ...updates } : null);
        return;
    }
    if (!user) return;
    const { data, error } = await supabase.from('profiles').update(updates).eq('id', user.id).select().single();
    if (!error && data) setProfile(data);
  };

  const isAdmin = profile?.role === 'admin';
  const isGestor = profile?.role === 'gestor';
  const canEdit = isAdmin || isGestor;

  return (
    <AuthContext.Provider value={{
      session,
      user,
      profile,
      isAuthenticated: !!session || isDevMode,
      isLoading,
      isDevMode,
      login,
      loginAsDev,
      signUp,
      logout,
      resetPassword,
      updatePassword,
      updateProfile,
      isAdmin,
      isGestor,
      canEdit
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
