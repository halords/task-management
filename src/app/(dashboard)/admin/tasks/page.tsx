'use client';

import { useTasks } from '@/lib/hooks/useTasks';
import { useAuth } from '@/lib/hooks/useAuth';
import { useActivities } from '@/lib/hooks/useActivities';
import { 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Search,
  Filter,
  Trash2,
  Plus,
  RefreshCcw,
  User as UserIcon,
  ChevronDown,
  LayoutDashboard,
  Eye
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge, Button } from '@/components/ui';
import { formatDate, isOverdue } from '@/lib/utils/formatDate';
import Link from 'next/link';
import { useState } from 'react';

export default function AdminTasksPage() {
  const { profile } = useAuth();
  const { tasks, refresh: refreshTasks, deleteTask, updateTaskStatus } = useTasks();
  const { activities, refresh: refreshActs, isLoading: actsLoading } = useActivities();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Guard: Determine if auth is still resolving identity
  const { isLoading: authLoading } = useAuth();

  if (authLoading || !profile) {
    return <div className="flex justify-center items-center h-[60vh]"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div></div>;
  }

  // Guard: Admins only
  if (profile?.role !== 'admin') {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center text-center">
        <AlertCircle className="h-16 w-16 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Access Denied</h2>
        <p className="text-slate-500 mt-2">You do not have permission to view global administration.</p>
        <Link href="/dashboard">
          <Button className="mt-6">Return to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([refreshTasks(), refreshActs()]);
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  const handleDelete = async (id: string, title: string) => {
    if (confirm(`Are you sure you want to delete task "${title}"? This cannot be undone.`)) {
      await deleteTask(id);
    }
  };

  const handleStatusUpdate = async (id: string, status: string) => {
    await updateTaskStatus(id, status);
  };

  // Pre-filter tasks
  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         task.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         task.profiles?.full_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'overdue' ? isOverdue(task.due_date) : task.status === statusFilter);
    return matchesSearch && matchesStatus;
  });

  // Filter activities to only those that contain at least one validly filtered task
  const relevantActivities = activities.filter(act => 
    filteredTasks.some(t => t.activity_id === act.id)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Task Management</h1>
          <p className="text-slate-500 mt-1">Supervise and manage todos across your organization</p>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="icon" 
            onClick={handleRefresh} 
            className={isRefreshing ? 'animate-spin' : ''}
          >
            <RefreshCcw className="h-4 w-4" />
          </Button>
          <Link href="/tasks/new">
            <Button className="flex items-center gap-2 shadow-lg shadow-indigo-600/20">
              <Plus className="h-5 w-5" /> New Task
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-4">
        <Card className="md:col-span-3 p-4 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by title, description or assignee..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="relative min-w-[160px]">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <select
                className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer appearance-none"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Task Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="overdue">Overdue</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between bg-indigo-600 text-white shadow-lg shadow-indigo-600/20">
          <div>
            <p className="text-xs font-medium opacity-80 uppercase tracking-widest">Active Search Tasks</p>
            <p className="text-3xl font-bold">{filteredTasks.length}</p>
          </div>
          <AlertCircle className="h-8 w-8 opacity-40" />
        </Card>
      </div>

      <div className="space-y-8 mt-6">
        {actsLoading ? (
          [1, 2].map(i => <Card key={i} className="p-6 h-40 animate-pulse bg-slate-50 dark:bg-slate-900/50"><div/></Card>)
        ) : relevantActivities.length > 0 ? (
          relevantActivities.map((activity) => {
            const actTasks = filteredTasks.filter(t => t.activity_id === activity.id);
            
            return (
              <Card key={activity.id} className="overflow-hidden p-0 border-slate-200 dark:border-slate-800">
                {/* Activity Header */}
                <div className="bg-slate-50 dark:bg-slate-900/80 p-5 pl-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                      <LayoutDashboard className="h-5 w-5 text-indigo-500" />
                      {activity.title}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 flex gap-2 items-center">
                      <span className="font-medium text-slate-700 dark:text-slate-300">{actTasks.length} visible tasks</span>
                      <span>•</span>
                      <span>{activity.description || 'No description provided.'}</span>
                    </p>
                  </div>
                  <Badge variant={activity.status === 'completed' ? 'success' : activity.status === 'ongoing' ? 'info' : 'warning'} className="uppercase px-3 py-1">
                    {activity.status} Activity
                  </Badge>
                </div>
                
                {/* Tasks List */}
                <div className="p-5 space-y-4">
                  {actTasks.map((task) => (
                    <div 
                      key={task.id} 
                      className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/50 hover:border-indigo-200 dark:hover:border-indigo-900/50 transition-colors"
                    >
                      <div className="flex items-start gap-4 flex-1">
                        <div className={`mt-1 h-12 w-1.5 rounded-full flex-shrink-0 ${
                          task.priority === 'high' ? 'bg-red-500 shadow-sm shadow-red-500/40' : 
                          task.priority === 'medium' ? 'bg-amber-500' : 'bg-blue-500'
                        }`} />
                        <div>
                          <div className="flex items-center gap-3 flex-wrap mb-1">
                            <Link href={`/tasks/${task.id}`} className="font-bold text-lg text-slate-900 dark:text-white hover:text-indigo-600 transition-colors leading-tight">
                              {task.title}
                            </Link>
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
                          </div>
                          <div className="flex items-center gap-4 mt-2 text-sm text-slate-500 dark:text-slate-400 font-medium">
                            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                              <UserIcon className="h-3.5 w-3.5" /> {task.profiles?.full_name || 'Unassigned'}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Clock className="h-4 w-4" /> 
                              <span className={task.status === 'overdue' ? 'text-red-500' : ''}>
                                {formatDate(task.due_date)}
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-center gap-4 border-t lg:border-t-0 pt-4 lg:pt-0">
                        <div className="flex items-center gap-2 border-l border-slate-100 dark:border-slate-800 pl-4 w-full sm:w-auto mt-2 sm:mt-0">
                          {task.status !== 'approved' && (
                            <Link href={`/tasks/${task.id}`} className="flex-1 sm:flex-initial">
                              <Button variant="outline" size="sm" className="w-full">Edit</Button>
                            </Link>
                          )}
                          {task.status !== 'approved' && (
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => handleDelete(task.id, task.title)}
                              className="text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all rounded-full"
                            >
                              <Trash2 className="h-5 w-5" />
                            </Button>
                          )}
                          {task.status === 'approved' && (
                             <Link href={`/tasks/${task.id}`} className="flex-1 sm:flex-initial">
                               <Button variant="outline" size="sm" className="w-full"><Eye className="h-4 w-4 mr-2"/>View Proof</Button>
                             </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })
        ) : (
          <div className="py-24 text-center bg-white dark:bg-slate-950 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
            <Search className="h-16 w-16 text-slate-200 dark:text-slate-800 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-400">Empty Administration</h3>
            <p className="text-slate-500 mt-2">No tasks found grouping under any active activities with the current filter.</p>
            <Button variant="ghost" onClick={() => {setSearchTerm(''); setStatusFilter('all');}} className="mt-4">
              Clear All Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
