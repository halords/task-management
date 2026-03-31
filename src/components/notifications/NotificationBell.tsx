'use client';

import { Bell } from 'lucide-react';
import { useNotifications } from '@/lib/hooks/useNotifications';
import { cn } from '@/components/ui';
import Link from 'next/link';

export function NotificationBell() {
  const { notifications } = useNotifications();
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <Link 
      href="/notifications" 
      className="relative p-2 text-slate-500 hover:text-indigo-600 transition-colors"
      aria-label="View notifications"
    >
      <Bell className="h-6 w-6" />
      {unreadCount > 0 && (
        <span className={cn(
          "absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-950",
          unreadCount > 9 && "w-6 h-5 rounded-lg px-1"
        )}>
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Link>
  );
}
