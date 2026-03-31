'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  CheckSquare, 
  Bell, 
  Settings, 
  LogOut,
  PlusCircle,
  Users,
  ShieldCheck,
  Database
} from 'lucide-react';
import { cn } from '@/components/ui';
import { useAuth } from '@/lib/hooks/useAuth';
import { useTeamState } from '@/lib/hooks/useTeamState';
import { useAppStore } from '@/store/useAppStore';

export function Sidebar() {
  const pathname = usePathname();
  const { profile, signOut } = useAuth();
  const { isTeamLeader } = useTeamState();
  const { isMobileMenuOpen, setIsMobileMenuOpen } = useAppStore();
  const isAdmin = profile?.role === 'admin';
  const isDeptHead = profile?.role === 'department_head';

  const menuItems = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  ];

  if (isDeptHead || isAdmin) {
    menuItems.push({ name: 'Manage Activity', href: '/activities', icon: LayoutDashboard });
    menuItems.push({ name: 'Create Activity', href: '/activities/new', icon: PlusCircle });
  } else if (isTeamLeader) {
    menuItems.push({ name: 'Manage Activity', href: '/activities', icon: LayoutDashboard });
  } else {
    menuItems.push({ name: 'My Tasks', href: '/tasks', icon: CheckSquare });
  }

  menuItems.push({ name: 'Notifications', href: '/notifications', icon: Bell });

  const adminItems = [
    { name: 'Manage Tasks', href: '/admin/tasks', icon: ShieldCheck },
    { name: 'User Management', href: '/admin/users', icon: Users },
    { name: 'System Logs', href: '/admin/logs', icon: Database },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
      
      <aside className={cn(
        "fixed left-0 top-0 z-40 h-screen w-64 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 transition-transform duration-300 lg:translate-x-0",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex h-full flex-col px-4 py-6">
        <div className="mb-8 flex items-center px-2">
          <div className="mr-3 flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 overflow-hidden shadow-sm">
            <img src="/assets/logo.svg" alt="Logo" className="h-full w-full object-cover scale-75" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            TaskFlow
          </span>
        </div>

        <div className="flex-1 space-y-6">
          <div>
            <p className="px-2 mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Overview
            </p>
            <nav className="space-y-1">
              {menuItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-slate-100 dark:hover:bg-slate-800/50",
                    pathname === item.href 
                      ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-300" 
                      : "text-slate-600 dark:text-slate-400"
                  )}
                >
                  <item.icon className="mr-3 h-5 w-5" />
                  {item.name}
                </Link>
              ))}
            </nav>
          </div>

          {isAdmin && (
            <div>
              <p className="px-2 mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Administration
              </p>
              <nav className="space-y-1">
                {adminItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-slate-100 dark:hover:bg-slate-800/50",
                      pathname === item.href 
                        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-300" 
                        : "text-slate-600 dark:text-slate-400"
                    )}
                  >
                    <item.icon className="mr-3 h-5 w-5" />
                    {item.name}
                  </Link>
                ))}
              </nav>
            </div>
          )}
        </div>

        <div className="mt-auto border-t border-slate-100 pt-6 dark:border-slate-800">
          <nav className="space-y-1">
            <Link
              href="/settings"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/50"
            >
              <Settings className="mr-3 h-5 w-5" />
              Settings
            </Link>
            <button
              onClick={() => signOut()}
              className="flex w-full items-center rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/10"
            >
              <LogOut className="mr-3 h-5 w-5" />
              Sign Out
            </button>
          </nav>
        </div>
      </div>
      </aside>
    </>
  );
}
