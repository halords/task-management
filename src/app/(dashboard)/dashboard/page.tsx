'use client';

import { useAuth } from '@/lib/hooks/useAuth';
import { useTasks } from '@/lib/hooks/useTasks';
import { useNotifications } from '@/lib/hooks/useNotifications';
import { useActivities } from '@/lib/hooks/useActivities';
import { useTeamState } from '@/lib/hooks/useTeamState';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  TrendingUp,
  ArrowRight,
  ListTodo,
  LayoutDashboard
} from 'lucide-react';
import { Card, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge, Button } from '@/components/ui';
import { formatDate, formatRelativeTime } from '@/lib/utils/formatDate';
import Link from 'next/link';

export default function DashboardPage() {
  const { profile } = useAuth();
  const { tasks } = useTasks();
  const { notifications } = useNotifications();
  const { activities, isLoading: actsLoading } = useActivities();
  const { isTeamLeader } = useTeamState();

  const isAdmin = profile?.role === 'admin';
  const isDeptHead = profile?.role === 'department_head';
  const isSupervisor = profile?.role === 'supervisor';
  
  // "Recent Activity" section is hidden for regular users
  const showActivityFeed = isAdmin || isDeptHead || isTeamLeader || isSupervisor;

  // Stats calculation
  const stats = {
    total: tasks.length,
    pending: tasks.filter(t => t.status === 'pending' || t.status === 'in_progress').length,
    completed: tasks.filter(t => t.status === 'approved' || t.status === 'completed').length,
    overdue: tasks.filter(t => t.status === 'overdue').length,
  };

  const unreadNotifications = notifications.filter(n => !n.is_read).slice(0, 3);
  
  // Group activities that have tasks we can see, or activities we are part of
  const relevantActivities = activities.filter(act => {
    // If admin or dept head, we might want to see them all
    if (isAdmin || isDeptHead) return true;
    
    // Otherwise, do we have any tasks under this activity?
    const actTasks = tasks.filter(t => t.activity_id === act.id);
    if (actTasks.length > 0) return true;
    
    // Are we in the team?
    if (act.teams?.team_members?.some(m => m.user_id === profile?.id)) return true;
    
    return false;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Welcome back, {profile?.full_name?.split(' ')[0] || 'User'} 👋
        </h1>
        <p className="text-slate-500 dark:text-slate-400">
          Here is what is happening with your activities today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total Tasks"
          value={stats.total}
          icon={ListTodo}
          trend={{ value: 12, isUp: true }}
          description={isAdmin ? "All assigned tasks" : "Your assigned tasks"}
        />
        <StatsCard
          title="Pending"
          value={stats.pending}
          icon={Clock}
          iconClassName="bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400"
          description="In progress or pending"
        />
        <StatsCard
          title="Completed"
          value={stats.completed}
          icon={CheckCircle2}
          iconClassName="bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400"
          description="Approved submissions"
        />
        <StatsCard
          title="Overdue"
          value={stats.overdue}
          icon={AlertCircle}
          iconClassName="bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400"
          description="Past deadline"
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left Side: Activity Grouped Tasks */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Your Activities
            </h2>
          </div>

          <div className="space-y-6">
            {actsLoading ? (
              [1, 2].map(i => <Card key={i} className="p-6 h-40 animate-pulse bg-slate-50 dark:bg-slate-900/50"><div/></Card>)
            ) : relevantActivities.length > 0 ? (
              relevantActivities.map((activity) => {
                const actTasks = tasks.filter(t => t.activity_id === activity.id);
                
                return (
                  <Card key={activity.id} className="overflow-hidden p-0 border-slate-200 dark:border-slate-800">
                    <div className="bg-slate-50 dark:bg-slate-900/50 p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                      <div>
                        <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                          <LayoutDashboard className="h-4 w-4 text-indigo-500" />
                          {activity.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {actTasks.length} {actTasks.length === 1 ? 'task' : 'tasks'}
                        </p>
                      </div>
                      <Badge variant={activity.status === 'completed' ? 'success' : activity.status === 'ongoing' ? 'info' : 'warning'}>
                        {activity.status}
                      </Badge>
                    </div>
                    
                    <div className="p-4 space-y-3">
                      {actTasks.length > 0 ? (
                        actTasks.map((task) => {
                          const isAssignedToMe = task.assigned_to === profile?.id;
                          
                          return (
                            <div 
                              key={task.id} 
                              className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                                isAssignedToMe 
                                  ? 'border-indigo-200 bg-indigo-50/50 dark:border-indigo-900/60 dark:bg-indigo-950/40 shadow-sm relative overflow-hidden' 
                                  : 'border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-950'
                              }`}
                            >
                              {isAssignedToMe && (
                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500 dark:bg-indigo-400" />
                              )}
                              <div className="flex items-center gap-4 pl-1">
                                <div className={`h-8 w-1 flex-shrink-0 rounded-full hidden sm:block ${
                                  task.priority === 'high' ? 'bg-red-500' : 
                                  task.priority === 'medium' ? 'bg-amber-500' : 'bg-blue-500'
                                }`} />
                                <div>
                                  <Link href={`/tasks/${task.id}`} className="font-semibold text-slate-800 dark:text-slate-100 hover:text-indigo-600 transition-colors">
                                    {task.title}
                                  </Link>
                                  {isAssignedToMe && (
                                    <span className="ml-2 inline-flex items-center rounded-sm bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300">
                                      Assigned to you
                                    </span>
                                  )}
                                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
                                    <span className={task.status === 'overdue' ? 'text-red-600 font-bold' : ''}>
                                      Due: {formatDate(task.due_date)}
                                    </span>
                                    <span>•</span>
                                    <span className="capitalize">{task.status.replace('_', ' ')}</span>
                                  </p>
                                </div>
                              </div>
                              <Link href={`/tasks/${task.id}`}>
                                <Button variant="ghost" size="sm" className="h-9 px-3 shrink-0 flex items-center gap-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20">
                                  <span className="hidden sm:inline">Open Task</span>
                                  <ArrowRight className="h-4 w-4" />
                                </Button>
                              </Link>
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-sm text-slate-500 italic p-2 text-center">No active tasks in this activity right now.</p>
                      )}
                    </div>
                  </Card>
                );
              })
            ) : (
              <Card className="p-12 text-center border-dashed border-slate-200 dark:border-slate-800">
                <div className="flex flex-col items-center gap-3">
                  <div className="h-16 w-16 bg-slate-50 dark:bg-slate-900 rounded-full flex justify-center items-center">
                    <LayoutDashboard className="h-8 w-8 text-slate-300 dark:text-slate-700" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">No active work found</h3>
                  <p className="font-medium text-sm text-slate-500 max-w-sm">
                    You aren't associated with any ongoing activities or tasks at the moment.
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>
        
        {/* Right Sidebar */}
        <div className="space-y-6">
          {showActivityFeed ? (
            <Card className="p-6">
              <CardTitle className="text-lg flex items-center gap-2 mb-4">
                <TrendingUp className="h-5 w-5 text-indigo-600" />
                Recent Activity
              </CardTitle>
              <div className="space-y-4">
                {unreadNotifications.length > 0 ? (
                  unreadNotifications.map((note) => (
                    <div key={note.id} className="flex gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0">
                      <div className="h-2 w-2 mt-2 rounded-full bg-indigo-600 flex-shrink-0" />
                      <div>
                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-snug">
                          {note.message}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          {formatRelativeTime(note.created_at)}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500 italic py-4 text-center">No new updates.</p>
                )}
              </div>
              <Link href="/notifications">
                <Button variant="ghost" size="sm" className="w-full mt-4 text-xs font-semibold">
                  View All Activity
                </Button>
              </Link>
            </Card>
          ) : (
             <Card className="p-6 bg-slate-50 border-none dark:bg-slate-900/40 text-center flex flex-col items-center py-10">
                <CheckCircle2 className="h-12 w-12 text-slate-300 dark:text-slate-700 mb-3" />
                <h3 className="font-bold text-slate-600 dark:text-slate-400">All caught up!</h3>
                <p className="text-xs text-slate-500 mt-1">Check back later for newly assigned tasks.</p>
             </Card>
          )}

          {isDeptHead && (
            <Card className="p-6 bg-indigo-600 text-white dark:bg-indigo-900/60 border-none">
              <CardTitle className="text-white mb-2">Management Action</CardTitle>
              <CardDescription className="text-indigo-100 mb-4 opacity-80">
                Instantly provision a new activity and assign a team.
              </CardDescription>
              <Link href="/activities/new">
                <Button className="w-full bg-white text-indigo-600 hover:bg-slate-50 border-none shadow-md">
                  Create New Activity
                </Button>
              </Link>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
