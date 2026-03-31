'use client';

import { Search, User, Menu } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { ThemeToggle } from './ThemeToggle';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { useAuth } from '@/lib/hooks/useAuth';
import { useAppStore } from '@/store/useAppStore';

export function Navbar() {
  const { profile } = useAuth();
  const { isMobileMenuOpen, setIsMobileMenuOpen } = useAppStore();

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/80 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/80 sm:px-6">
      <div className="flex flex-1 items-center gap-4">
        <button 
          className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-lg dark:hover:bg-slate-800"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          <Menu className="h-6 w-6" />
        </button>
        
        <div className="relative hidden max-w-md w-full sm:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input 
            placeholder="Search tasks or files..." 
            className="pl-10 bg-slate-50 border-none h-9 focus-visible:ring-1"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <ThemeToggle />
        <NotificationBell />
        
        <div className="h-8 w-[1px] bg-slate-200 dark:bg-slate-800 mx-1 sm:mx-2 hidden sm:block" />
        
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold text-slate-900 dark:text-white leading-none">
              {profile?.full_name || 'User'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 capitalize mt-1">
              {profile?.role || 'Member'}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 font-bold dark:bg-indigo-900/30 dark:text-indigo-400 border-2 border-white dark:border-slate-800 shadow-sm overflow-hidden">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <User className="h-5 w-5" />
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
