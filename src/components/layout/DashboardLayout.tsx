'use client';

import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import { useAppStore } from '@/store/useAppStore';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile, isLoading, signOut } = useAuth();
  const { hasHydrated } = useAppStore();
  const [showError, setShowError] = useState(false);

  useEffect(() => {
    // Only show error screen if we've waited 3 seconds, hydrated, and still have no profile
    let timer: NodeJS.Timeout;
    if (!profile && !isLoading && hasHydrated) {
      timer = setTimeout(() => {
        setShowError(true);
      }, 3000);
    } else {
      setShowError(false);
    }
    return () => clearTimeout(timer);
  }, [profile, isLoading, hasHydrated]);

  // If we haven't hydrated from localStorage yet, or if useAuth is doing a hard load
  if (!hasHydrated || (isLoading && !profile)) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
          <p className="text-sm font-medium text-slate-500 animate-pulse">Loading workspace...</p>
        </div>
      </div>
    );
  }

  const handleCreateRepair = async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) return;

    const { data, error } = await supabase
      .from('profiles')
      .insert({
        id: user.id,
        full_name: user.user_metadata?.full_name || 'User',
        avatar_url: user.user_metadata?.avatar_url || null,
        email: user.email,
        role: user.user_metadata?.role || 'user'
      })
      .select()
      .single();

    if (error) {
      console.error('Repair error:', error);
      alert('Could not repair profile. Ensure you have run the SQL schema first.');
    } else {
      window.location.reload();
    }
  };

  // Only show the error screen if we have verified after the grace period
  // that there is truly no profile.
  if (showError) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-8 border border-slate-200 dark:border-slate-800 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-900/20 mb-6">
            <svg className="h-10 w-10 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Workspace Error</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-8 leading-relaxed">
            Your account is authenticated, but we couldn't load your profile. This might be a network flicker or a missing database record.
          </p>
          <div className="space-y-3">
            <button 
              onClick={() => window.location.reload()}
              className="w-full bg-indigo-600 text-white font-bold py-3 px-4 rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 dark:shadow-none"
            >
              Retry Connection
            </button>
            <button 
              onClick={() => handleCreateRepair()}
              className="w-full bg-slate-100 text-slate-600 font-bold py-3 px-4 rounded-xl hover:bg-slate-200 transition-colors border border-slate-200"
            >
              Fix/Repair Profile
            </button>
            <button 
              onClick={() => signOut()}
              className="w-full text-slate-400 text-sm hover:text-red-500 transition-colors py-2"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      <Sidebar />
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-500">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
