'use client';

import { useState, useMemo } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { useTasks } from '@/lib/hooks/useTasks';
import { TaskFilters } from '@/components/tasks/TaskFilters';
import { Card } from '@/components/ui/Card';
import { Badge, Button } from '@/components/ui';
import { 
  Calendar, 
  MoreHorizontal, 
  Eye, 
  Trash2, 
  FileText,
  User,
  Search
} from 'lucide-react';
import { formatDate, formatRelativeTime, isOverdue } from '@/lib/utils/formatDate';
import Link from 'next/link';

export default function TasksPage() {
  const { profile } = useAuth();
  const { tasks, refresh } = useTasks();
  
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [search, setSearch] = useState('');

  const isAdmin = profile?.role === 'admin';

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchStatus = status === 'all' || task.status === status;
      const matchPriority = priority === 'all' || task.priority === priority;
      const matchSearch = task.title.toLowerCase().includes(search.toLowerCase()) || 
                         task.description?.toLowerCase().includes(search.toLowerCase());
      return matchStatus && matchPriority && matchSearch;
    });
  }, [tasks, status, priority, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Tasks
        </h1>
        <p className="text-slate-500 dark:text-slate-400">
          Manage, track, and assign tasks across your workspace.
        </p>
      </div>

      <TaskFilters 
        status={status} 
        setStatus={setStatus}
        priority={priority}
        setPriority={setPriority}
        search={search}
        setSearch={setSearch}
        isAdmin={isAdmin}
      />

      <div className="grid gap-4">
        {filteredTasks.length > 0 ? (
          filteredTasks.map((task) => (
            <Card key={task.id} className="p-0 overflow-hidden hover:shadow-md transition-shadow group">
              <div className="flex flex-col sm:flex-row sm:items-center">
                {/* Priority Indicator */}
                <div className={`w-full sm:w-1.5 h-1.5 sm:h-auto self-stretch ${
                  task.priority === 'high' ? 'bg-red-500' : 
                  task.priority === 'medium' ? 'bg-amber-500' : 'bg-blue-500'
                }`} />
                
                <div className="flex-1 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/tasks/${task.id}`} className="font-bold text-lg text-slate-900 dark:text-white hover:text-indigo-600 transition-colors mr-2">
                        {task.title}
                      </Link>
                      
                      <Badge variant={
                        task.priority === 'high' ? 'error' : 
                        task.priority === 'medium' ? 'warning' : 'info'
                      } className="text-[10px] uppercase font-black tracking-tighter px-2">
                        [{task.priority}]
                      </Badge>

                      {isOverdue(task.due_date) && (
                        <Badge variant="error" className="uppercase font-black text-[10px] px-2 shadow-sm shadow-red-500/20 bg-red-500 text-white">
                          [Overdue]
                        </Badge>
                      )}
                      
                      {task.status !== 'overdue' && (
                        <Badge variant={
                          task.status === 'approved' ? 'success' : 
                          task.status === 'pending' ? 'default' : 'warning'
                        } className={`uppercase font-black text-[10px] px-2 ${task.status === 'approved' ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/20' : ''}`}>
                          [{task.status.replace('_', ' ')}]
                        </Badge>
                      )}

                      {task.submissions && task.submissions.length > 0 && (
                        <a href={task.submissions[0].mov_url} target="_blank" rel="noreferrer">
                          <Button variant="outline" size="sm" className="h-6 px-3 ml-1 text-xs font-bold text-indigo-600 border-indigo-200 hover:bg-indigo-50 dark:border-indigo-900 dark:hover:bg-indigo-950/40">
                            {task.mode_of_verification === 'image' ? 'View Image' : 'Open Link'}
                          </Button>
                        </a>
                      )}
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-1 max-w-2xl">
                      {task.description || 'No description provided.'}
                    </p>
                    
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-xs font-medium text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        <span className={isOverdue(task.due_date) && task.status !== 'approved' ? 'text-red-500 font-bold' : ''}>
                          Due: {formatDate(task.due_date)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5" />
                        <span>Assigned to: {task.profiles?.full_name || 'Unassigned'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5" />
                        <span className="capitalize">{task.mode_of_verification} MOV</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Link href={`/tasks/${task.id}`}>
                      <Button variant="outline" size="sm" className="h-9 px-3">
                        <Eye className="mr-2 h-4 w-4" /> View
                      </Button>
                    </Link>
                    {isAdmin && task.status !== 'approved' && (
                      <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:text-red-600 truncate">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-950/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800">
            <div className="h-16 w-16 bg-slate-50 dark:bg-slate-900 rounded-full flex items-center justify-center mb-4">
              <Search className="h-8 w-8 text-slate-300 dark:text-slate-700" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">No tasks found</h3>
            <p className="text-slate-500 dark:text-slate-400 max-w-xs text-center mt-1">
              Refine your search or filters to see more tasks.
            </p>
            {(status !== 'all' || priority !== 'all' || search !== '') && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="mt-4 text-indigo-600"
                onClick={() => { setStatus('all'); setPriority('all'); setSearch(''); }}
              >
                Clear all filters
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
