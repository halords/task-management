'use client';

import { useAuth } from '@/lib/hooks/useAuth';
import { useActivities } from '@/lib/hooks/useActivities';
import { useTeamState } from '@/lib/hooks/useTeamState';
import { createClient } from '@/lib/supabase/client';
import { Card } from '@/components/ui/Card';
import { Badge, Button } from '@/components/ui';
import { 
  Users, 
  LayoutDashboard, 
  PlusCircle, 
  ArrowRight,
  Clock,
  User as UserIcon,
  Trash2,
  Edit2,
  CheckCircle,
  Eye
} from 'lucide-react';
import Link from 'next/link';
import { formatDate, isOverdue } from '@/lib/utils/formatDate';

export default function ActivitiesPage() {
  const { profile } = useAuth();
  const { isTeamLeader } = useTeamState();
  const { activities, isLoading, refresh } = useActivities();
  const supabase = createClient();

  if (!profile) return null;

  const isDepartmentHead = profile.role === 'department_head';
  const isAdmin = profile.role === 'admin';
  const canCreate = isDepartmentHead || isAdmin;

  const relevantActivities = activities.filter(activity => {
    if (isAdmin || isDepartmentHead) return true;
    
    if (isTeamLeader && activity.teams?.team_members) {
      return activity.teams.team_members.some(
        member => member.user_id === profile.id && member.role_in_team === 'leader'
      );
    }
    
    return false;
  });

  const handleDeleteTask = async (id: string, title: string) => {
    if (confirm(`Are you sure you want to delete task "${title}"?`)) {
      await supabase.from('tasks').delete().eq('id', id);
      refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Manage Activity
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            {isDepartmentHead ? 'Manage your department activities and assigned teams.' : 'Manage activities and tasks for your team.'}
          </p>
        </div>
        
        {canCreate && (
          <Link href="/activities/new">
            <Button className="flex items-center gap-2 shadow-sm">
              <PlusCircle className="h-4 w-4" />
              Create Activity
            </Button>
          </Link>
        )}
      </div>

      <div className="space-y-8 mt-6">
        {isLoading ? (
          [1, 2].map(i => <Card key={i} className="p-6 h-40 animate-pulse bg-slate-50 dark:bg-slate-900/50"><div/></Card>)
        ) : relevantActivities.length > 0 ? (
          relevantActivities.map(activity => {
            const teamMembers = activity.teams?.team_members || [];
            const leader = teamMembers.find(m => m.role_in_team === 'leader');
            const actTasks = activity.tasks || [];
            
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
                      <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1">
                        <UserIcon className="h-3 w-3" /> Team Leader: {leader?.profiles?.full_name || 'None'}
                      </span>
                      <span>•</span>
                      <span>{actTasks.length} nested tasks</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={activity.status === 'completed' ? 'success' : activity.status === 'ongoing' ? 'info' : 'warning'} className="uppercase px-3 py-1 hidden sm:flex">
                      {activity.status} Activity
                    </Badge>
                    {isTeamLeader && leader?.user_id === profile.id && (
                      <Link href={`/tasks/new?activity_id=${activity.id}`} className="block">
                        <Button variant="outline" size="sm" className="h-8 shadow-sm whitespace-nowrap">
                          Add Task
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
                
                {/* Nested Tasks Display */}
                <div className="p-5 space-y-4">
                  {actTasks.length > 0 ? actTasks.map((task) => (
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
                          <div className="flex flex-wrap items-center gap-2 mb-1">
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
                          <div className="flex items-center gap-4 mt-2 text-sm text-slate-500 dark:text-slate-400 font-medium">
                            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                              <UserIcon className="h-3.5 w-3.5" /> {task.profiles?.full_name || 'Unassigned'}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Clock className="h-4 w-4" /> 
                              <span className={isOverdue(task.due_date) && task.status !== 'approved' ? 'text-red-500 font-bold' : ''}>
                                {formatDate(task.due_date)}
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 border-l border-slate-100 dark:border-slate-800 pl-4 w-full sm:w-auto mt-2 sm:mt-0">
                         {/* Team Leader Special Buttons */}
                         {isTeamLeader && leader?.user_id === profile.id && task.status === 'submitted' && (
                           <Link href={`/tasks/${task.id}`}>
                             <Button variant="primary" size="sm" className="h-9 px-3 border-emerald-500 bg-emerald-500 hover:bg-emerald-600 shadow-sm text-white">
                               <CheckCircle className="mr-2 h-4 w-4" /> Approve
                             </Button>
                           </Link>
                         )}

                         {/* View / Edit Button */}
                         <Link href={`/tasks/${task.id}`} className="flex-1 sm:flex-initial">
                            <Button variant="outline" size="sm" className="h-9">
                              {task.status !== 'approved' && isTeamLeader && leader?.user_id === profile.id ? (
                                <><Edit2 className="mr-2 h-4 w-4" /> Edit</>
                              ) : (
                                <><Eye className="mr-2 h-4 w-4" /> View</>
                              )}
                            </Button>
                         </Link>

                         {/* Delete Button (Hidden if Approved) */}
                         {task.status !== 'approved' && isTeamLeader && leader?.user_id === profile.id && (
                           <Button 
                             variant="ghost" 
                             size="icon" 
                             onClick={() => handleDeleteTask(task.id, task.title)}
                             className="text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all rounded-full h-9 w-9 shrink-0"
                           >
                             <Trash2 className="h-4 w-4" />
                           </Button>
                         )}
                      </div>
                    </div>
                  )) : (
                    <div className="text-center py-6 text-slate-500">
                      No tasks assigned to this activity yet.
                    </div>
                  )}
                </div>
              </Card>
            );
          })
        ) : (
          <div className="col-span-1 md:col-span-2 lg:col-span-3 py-16 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <LayoutDashboard className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">No Activities Found</h3>
            <p className="text-slate-500 mt-1 max-w-sm mx-auto">
              There are no active activities under your management logic right now.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
