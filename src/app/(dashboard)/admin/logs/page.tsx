'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { createClient } from '@/lib/supabase/client';
import { Card } from '@/components/ui/Card';
import { Badge, Button } from '@/components/ui';
import { AlertCircle, Database, FileJson, ChevronDown, ChevronUp, Clock, User as UserIcon } from 'lucide-react';
import { formatDate } from '@/lib/utils/formatDate';
import { SystemLog } from '@/types';

export default function SystemLogsPage() {
  const { profile: currentUser, isLoading: authLoading } = useAuth();
  const supabase = createClient();
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedLog, setExpandedLog] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser?.role !== 'admin') return;

    const fetchLogs = async () => {
      try {
        const { data, error } = await supabase
          .from('system_logs')
          .select('*, profiles!system_logs_actor_id_fkey(full_name, email)')
          .order('created_at', { ascending: false })
          .limit(100);

        if (error) throw error;
        setLogs(data as any);
      } catch (err) {
        console.error('Error fetching logs:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchLogs();
  }, [currentUser, supabase]);

  if (authLoading || !currentUser) {
    return <div className="flex justify-center items-center h-[60vh]"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div></div>;
  }

  if (currentUser.role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center h-[60vh]">
        <AlertCircle className="h-16 w-16 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold dark:text-white">Access Denied</h2>
        <p className="text-slate-500 mt-2">Only administrators can view the global audit trail.</p>
      </div>
    );
  }

  const getActionColor = (action: string) => {
    switch (action) {
      case 'INSERT': return 'success';
      case 'UPDATE': return 'warning';
      case 'DELETE': return 'error';
      default: return 'default';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
            <Database className="h-8 w-8 text-slate-400" />
            System Audit Trail
          </h1>
          <p className="text-slate-500 mt-1">Immutable record of all database modifications.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 text-sm text-slate-500 bg-slate-100 dark:bg-slate-800 px-4 py-2 rounded-full font-medium">
            <Clock className="h-4 w-4" />
            Last 100 Events
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {isLoading ? (
           [1, 2, 3, 4].map(i => (
             <Card key={i} className="p-6 h-24 animate-pulse bg-slate-50 dark:bg-slate-900/50"><div/></Card>
           ))
        ) : logs.length > 0 ? (
          logs.map((log) => (
            <Card key={log.id} className="overflow-hidden bg-white dark:bg-slate-950/50 border-slate-200 dark:border-slate-800">
               <div 
                 className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors"
                 onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
               >
                 <div className="flex items-start sm:items-center gap-4">
                   <Badge variant={getActionColor(log.action)} className="uppercase font-bold w-20 justify-center">
                     {log.action}
                   </Badge>
                   <div>
                     <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                       {log.entity_type}
                       <span className="text-xs font-normal text-slate-400 font-mono">
                         {log.entity_id?.split('-')[0]}...
                       </span>
                     </p>
                     <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                       <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                         <UserIcon className="h-3 w-3" />
                         {log.profiles?.full_name || 'System / Unassigned'}
                       </span>
                       <span className="flex items-center gap-1">
                         <Clock className="h-3 w-3" />
                         {formatDate(log.created_at)}
                       </span>
                     </div>
                   </div>
                 </div>
                 <Button variant="ghost" size="icon" className="shrink-0 h-8 w-8 rounded-full sm:self-center">
                   {expandedLog === log.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                 </Button>
               </div>

               {expandedLog === log.id && (
                 <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid gap-6 md:grid-cols-2">
                   {log.old_data && (
                     <div className="space-y-2">
                       <p className="text-xs font-bold uppercase text-slate-500 flex items-center gap-2">
                         <FileJson className="h-3 w-3" /> Old Data
                       </p>
                       <pre className="text-xs bg-white dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto text-slate-700 dark:text-slate-300">
                         {JSON.stringify(log.old_data, null, 2)}
                       </pre>
                     </div>
                   )}
                   {log.new_data && (
                     <div className="space-y-2">
                       <p className="text-xs font-bold uppercase text-indigo-500 flex items-center gap-2">
                         <FileJson className="h-3 w-3" /> New Data
                       </p>
                       <pre className="text-xs bg-white dark:bg-slate-950 p-3 rounded-lg border border-indigo-100 dark:border-indigo-900/50 overflow-x-auto text-indigo-700 dark:text-indigo-300">
                         {JSON.stringify(log.new_data, null, 2)}
                       </pre>
                     </div>
                   )}
                 </div>
               )}
            </Card>
          ))
        ) : (
          <Card className="p-12 text-center text-slate-500 border-dashed">
            <Database className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p>No audit logs available yet.</p>
          </Card>
        )}
      </div>
    </div>
  );
}
