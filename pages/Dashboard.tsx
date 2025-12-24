import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import GlobalView from '../components/dashboard/GlobalView';
import OscView from '../components/dashboard/OscView';
import ProjectView from '../components/dashboard/ProjectView';
import { Skeleton, CardSkeleton } from '../components/Skeleton';
import { Sun, Moon, CloudSun } from 'lucide-react';

const Dashboard: React.FC = () => {
  const { currentOsc, currentProject } = useAppContext();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [greeting, setGreeting] = useState('');
  const [GreetingIcon, setGreetingIcon] = useState<any>(Sun);

  // Time-based greeting logic
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      setGreeting('Bom dia');
      setGreetingIcon(CloudSun);
    } else if (hour >= 12 && hour < 18) {
      setGreeting('Boa tarde');
      setGreetingIcon(Sun);
    } else {
      setGreeting('Boa noite');
      setGreetingIcon(Moon);
    }
  }, []);

  // Simulate loading state for smoother transitions
  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => setIsLoading(false), 600);
    return () => clearTimeout(timer);
  }, [currentOsc, currentProject]);

  if (isLoading) {
      return (
        <div className="space-y-6 md:space-y-8 pb-12 animate-pulse">
          <Skeleton variant="rectangular" className="h-64 w-full" />
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
             <CardSkeleton /><CardSkeleton /><CardSkeleton />
          </div>
        </div>
      );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      {!currentOsc && !currentProject && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in mb-2">
           <div>
              <h1 className="text-3xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
                 <GreetingIcon className="text-sky-500" size={32} />
                 {greeting}, {user?.name?.split(' ')[0] || 'Gestor'}.
              </h1>
              <p className="text-slate-500 dark:text-slate-400 mt-1">Aqui está o resumo da execução financeira do município.</p>
           </div>
           <div className="text-sm text-slate-400 dark:text-slate-500 font-medium bg-slate-100 dark:bg-white/5 px-4 py-2 rounded-full border border-slate-200 dark:border-white/10">
              {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
           </div>
        </div>
      )}

      {/* Orchestrate Views based on Context depth */}
      {currentProject ? <ProjectView /> : currentOsc ? <OscView /> : <GlobalView />}
    </div>
  );
};

export default Dashboard;