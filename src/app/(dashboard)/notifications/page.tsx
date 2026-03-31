'use client';

import { useNotifications } from '@/lib/hooks/useNotifications';
import { Card } from '@/components/ui/Card';
import { Button, Badge } from '@/components/ui';
import { 
  Bell, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Calendar,
  MoreVertical,
  Check
} from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils/formatDate';
import Link from 'next/link';

export default function NotificationsPage() {
  const { notifications, markAsRead } = useNotifications();

  const getIcon = (type: string) => {
    switch (type) {
      case 'task_assigned': return <Calendar className="h-5 w-5 text-blue-500" />;
      case 'deadline_warning': return <Clock className="h-5 w-5 text-amber-500" />;
      case 'deadline_due': return <AlertCircle className="h-5 w-5 text-red-500" />;
      case 'task_submitted': return <CheckCircle2 className="h-5 w-5 text-indigo-500" />;
      case 'task_approved': return <CheckCircle2 className="h-5 w-5 text-emerald-500" />;
      case 'task_rejected': return <AlertCircle className="h-5 w-5 text-red-500" />;
      default: return <Bell className="h-5 w-5 text-slate-500" />;
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Notifications
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            Stay updated with task assignments, deadlines, and approvals.
          </p>
        </div>
        {unreadCount > 0 && (
          <Badge variant="info" className="px-3 py-1 font-bold">
            {unreadCount} New
          </Badge>
        )}
      </div>

      <div className="grid gap-3">
        {notifications.length > 0 ? (
          notifications.map((note) => (
            <Card 
              key={note.id} 
              className={`p-5 transition-all hover:shadow-md border-l-4 ${
                !note.is_read 
                  ? 'border-indigo-600 bg-indigo-50/20 dark:bg-indigo-900/10' 
                  : 'border-transparent'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`mt-1 flex h-10 w-10 items-center justify-center rounded-xl bg-white dark:bg-slate-900 shadow-sm border border-slate-100 dark:border-slate-800`}>
                  {getIcon(note.type)}
                </div>
                
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <p className={`text-sm ${!note.is_read ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'}`}>
                      {note.message}
                    </p>
                    {note.is_read ? (
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Read</span>
                    ) : (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-7 px-2 text-[11px] text-indigo-600 font-bold"
                        onClick={() => markAsRead(note.id)}
                      >
                        <Check className="mr-1 h-3 w-3" /> Mark Read
                      </Button>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <span>{formatRelativeTime(note.created_at)}</span>
                    {note.related_task_id && (
                      <Link 
                        href={`/tasks/${note.related_task_id}`}
                        className="text-indigo-600 font-bold hover:underline"
                      >
                        View Task
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          ))
        ) : (
          <Card className="p-16 flex flex-col items-center justify-center border-dashed text-center">
            <div className="h-20 w-20 bg-slate-50 dark:bg-slate-900 rounded-full flex items-center justify-center mb-6">
              <Bell className="h-10 w-10 text-slate-300 dark:text-slate-700" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">All caught up!</h3>
            <p className="text-slate-500 max-w-xs mt-2">
              You don't have any notifications at the moment.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
