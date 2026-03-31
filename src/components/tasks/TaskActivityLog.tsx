'use client';

import { ActivityLog, Profile } from '@/types';
import { formatRelativeTime } from '@/lib/utils/formatDate';
import { 
  CheckCircle2, 
  XCircle, 
  MessageSquare, 
  PlusCircle, 
  UserPlus, 
  Clock,
  ExternalLink
} from 'lucide-react';
import { Badge } from '@/components/ui';

interface TaskActivityLogProps {
  activities: (ActivityLog & { profiles?: Profile })[];
}

export function TaskActivityLog({ activities }: TaskActivityLogProps) {
  const getIcon = (action: string) => {
    switch (action) {
      case 'task_created': return <PlusCircle className="h-4 w-4 text-slate-500" />;
      case 'task_assigned': return <UserPlus className="h-4 w-4 text-blue-500" />;
      case 'task_submitted': return <CheckCircle2 className="h-4 w-4 text-amber-500" />;
      case 'task_approved': return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
      case 'task_rejected': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'deadline_urgent': return <Clock className="h-4 w-4 text-amber-600" />;
      default: return <MessageSquare className="h-4 w-4 text-slate-400" />;
    }
  };

  const getLabel = (action: string) => {
    return action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <div className="space-y-6">
      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Task Activity Log
      </h3>
      
      <div className="relative space-y-4 before:absolute before:left-2 before:top-2 before:h-[calc(100%-16px)] before:w-[2px] before:bg-slate-100 dark:before:bg-slate-800">
        {activities.length > 0 ? (
          activities.map((activity) => (
            <div key={activity.id} className="relative pl-8 group">
              <div className="absolute left-0 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full bg-white dark:bg-slate-900 ring-4 ring-slate-50 dark:ring-slate-950 z-10 transition-transform group-hover:scale-110 shadow-sm border border-slate-100 dark:border-slate-800">
                {getIcon(activity.action)}
              </div>
              
              <div className="flex flex-col space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {activity.profiles?.full_name || 'System'}
                  </span>
                  <Badge variant="default" className="text-[10px] h-4 py-0 px-1.5 opacity-70">
                    {getLabel(activity.action)}
                  </Badge>
                  <span className="text-[11px] text-slate-400 font-medium ml-auto">
                    {formatRelativeTime(activity.created_at)}
                  </span>
                </div>
                
                {activity.metadata?.mov_url && (
                  <a 
                    href={activity.metadata.mov_url} 
                    target="_blank" 
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-indigo-600 font-semibold hover:underline mt-1"
                  >
                    <ExternalLink className="h-3 w-3" />
                    View Proof Submission
                  </a>
                )}
                
                {activity.metadata?.feedback && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 italic bg-slate-50 dark:bg-slate-900/50 p-2 rounded-md mt-1 border-l-2 border-indigo-200 dark:border-indigo-900/30">
                    "{activity.metadata.feedback}"
                  </p>
                )}
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-slate-500 py-4 italic pl-8">No activity recorded yet.</p>
        )}
      </div>
    </div>
  );
}
