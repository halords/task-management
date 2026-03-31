'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Task, Submission, Profile, ActivityLog } from '@/types';
import { useAuth } from '@/lib/hooks/useAuth';
import { Card, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge, Button, Input, Textarea } from '@/components/ui';
import { 
  Calendar, 
  Clock, 
  User, 
  Shield, 
  FileText, 
  CheckCircle, 
  XCircle, 
  ArrowLeft,
  ExternalLink,
  AlertCircle,
  RefreshCcw
} from 'lucide-react';
import { formatDate, getCountdown, isOverdue } from '@/lib/utils/formatDate';
import { SubmitMOVForm } from '@/components/submissions/SubmitMOVForm';
import { TaskActivityLog } from '@/components/tasks/TaskActivityLog';
import { useTeamState } from '@/lib/hooks/useTeamState';

export default function TaskDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { profile } = useAuth();
  const supabase = createClient();

  const [task, setTask] = useState<Task | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [activities, setActivities] = useState<(ActivityLog & { profiles?: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [isTeamLeader, setIsTeamLeader] = useState(false);
  
  const [users, setUsers] = useState<Profile[]>([]);
  const [isReassigning, setIsReassigning] = useState(false);
  const [reassignLoading, setReassignLoading] = useState(false);

  const fetchTaskData = useCallback(async () => {
    setLoading(true);
    
    // Fetch task and profiles
    const { data: taskData, error: taskError } = await supabase
      .from('tasks')
      .select('*, profiles!tasks_assigned_to_fkey(full_name, avatar_url, email)')
      .eq('id', id)
      .single();

    if (taskError) {
      console.error(taskError);
      router.push('/tasks');
      return;
    }

    setTask(taskData as any);

    // Fetch latest submission
    const { data: subData } = await supabase
      .from('submissions')
      .select('*')
      .eq('task_id', id)
      .order('submitted_at', { ascending: false })
      .limit(1)
      .single();

    setSubmission(subData as any);

    // Fetch activity log
    const { data: logData } = await supabase
      .from('activity_log')
      .select('*, profiles(full_name, avatar_url)')
      .eq('task_id', id)
      .order('created_at', { ascending: false });

    setActivities(logData as any[] || []);

    // Check if user is the Team Leader for this task's specific activity
    if (profile && taskData?.activity_id) {
      const { data: teamData } = await supabase
        .from('teams')
        .select('team_members!inner(user_id, role_in_team)')
        .eq('activity_id', taskData.activity_id)
        .eq('team_members.user_id', profile.id)
        .eq('team_members.role_in_team', 'leader')
        .single();
      
      setIsTeamLeader(!!teamData);
    }

    setLoading(false);
  }, [id, supabase, router, profile]);

  useEffect(() => {
    fetchTaskData();
    
    // Realtime subscription for updates
    const channel = supabase
      .channel(`task-detail-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks', filter: `id=eq.${id}` }, () => fetchTaskData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'submissions', filter: `task_id=eq.${id}` }, () => fetchTaskData())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_log', filter: `task_id=eq.${id}` }, () => fetchTaskData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, supabase, fetchTaskData]);

  const handleReview = async (status: 'approved' | 'rejected') => {
    if (!profile || (!isTeamLeader && profile.role !== 'admin') || !task) return;
    
    if (status === 'approved' && !remarks.trim()) {
      alert("Remarks are strictly required before approving a task.");
      return;
    }

    setActionLoading(true);
    
    // 1. Update task status and remarks
    const { error: taskError } = await supabase
      .from('tasks')
      .update({ status, remarks: remarks || null })
      .eq('id', id);

    if (taskError) {
      console.error(taskError);
      setActionLoading(false);
      return;
    }

    // 2. Update submission status
    if (submission) {
      await supabase
        .from('submissions')
        .update({ status, feedback: remarks })
        .eq('id', submission.id);
    }

    // 3. Log activity
    await supabase.from('activity_log').insert({
      task_id: id,
      actor_id: profile.id,
      action: status === 'approved' ? 'task_approved' : 'task_rejected',
      metadata: { feedback: remarks },
    });

    setActionLoading(false);
    setRemarks('');
    router.refresh();
  };

  const handleReassign = async (newUserId: string) => {
    if (!newUserId || !task || !profile) return;
    setReassignLoading(true);

    const { error: taskError } = await supabase
      .from('tasks')
      .update({ assigned_to: newUserId })
      .eq('id', id);

    if (taskError) {
      console.error(taskError);
      setReassignLoading(false);
      return;
    }

    // Attempt to parse name of new user
    const newUser = users.find(u => u.id === newUserId);
    
    await supabase.from('activity_log').insert({
      task_id: id,
      actor_id: profile.id,
      action: 'task_reassigned',
      metadata: { target_user: newUserId, target_name: newUser?.full_name || 'unknown' },
    });

    setReassignLoading(false);
    setIsReassigning(false);
    fetchTaskData();
  };

  const loadUsersForReassignment = async () => {
    if (users.length > 0) {
      setIsReassigning(true);
      return;
    }
    const { data } = await supabase.from('profiles').select('*').in('role', ['user', 'supervisor']);
    if (data) setUsers(data);
    setIsReassigning(true);
  };

  if (loading) {
    return (
      <div className="flex h-64 w-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (!task) return null;

  const isAdmin = profile?.role === 'admin';
  const isAssigned = profile?.id === task.assigned_to;
  const isSubmissionPending = task.status === 'submitted' && submission?.status === 'pending';
  const showSubmitForm = isAssigned && (task.status === 'pending' || task.status === 'rejected' || task.status === 'overdue');

  const daysUntilDue = (new Date(task.due_date).getTime() - new Date().getTime()) / (1000 * 3600 * 24);
  const isEligibleByTime = daysUntilDue >= 3;
  const isDeptHeadOrAdmin = profile?.role === 'department_head' || profile?.role === 'admin';
  const canReassign = task.status !== 'approved' && (isDeptHeadOrAdmin || (isTeamLeader && isEligibleByTime));

  return (
    <div className="mx-auto max-w-5xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => router.back()} className="text-slate-500 hover:text-slate-900 group">
          <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Back to list
        </Button>
        <div className="flex items-center gap-2">
          {isOverdue(task.due_date) && (
            <Badge variant="error" className="px-4 py-1 text-sm font-black uppercase tracking-wider shadow-sm shadow-red-500/20 bg-red-500 text-white">
              Overdue
            </Badge>
          )}

          {task.status !== 'overdue' && (
            <Badge variant={
              task.status === 'approved' ? 'success' : 
              task.status === 'pending' ? 'default' : 'warning'
            } className={`px-4 py-1 text-sm font-black uppercase tracking-wider ${task.status === 'approved' ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/20' : ''}`}>
              {task.status.replace('_', ' ')}
            </Badge>
          )}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Content: Task Info & Activity */}
        <div className="lg:col-span-2 space-y-8">
          <section className="space-y-4">
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {task.title}
            </h1>
            <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
              {task.description || 'No description available for this task.'}
            </p>
          </section>

          {/* Activity Log */}
          <Card className="p-8">
            <TaskActivityLog activities={activities} />
          </Card>
        </div>

        {/* Sidebar: Details & Actions */}
        <div className="space-y-6">
          <Card className="p-6 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-500 mb-6 border-b pb-4">
              <Shield className="h-4 w-4" /> Task Details
            </h3>
            
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">Priority</span>
                <Badge variant={
                  task.priority === 'high' ? 'error' : 
                  task.priority === 'medium' ? 'warning' : 'info'
                } className="capitalize">
                  {task.priority}
                </Badge>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">MOV Type</span>
                <Badge variant="default" className="capitalize">
                  {task.mode_of_verification} Proof
                </Badge>
              </div>

              <div className="space-y-2">
                <span className="flex items-center justify-between text-sm font-medium text-slate-500">
                  Assigned To
                  {canReassign && !isReassigning && (
                    <Button 
                      variant="outline"
                      size="sm"
                      onClick={loadUsersForReassignment}
                      className="h-7 text-xs px-3 shadow-sm bg-white hover:bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-slate-900 dark:border-indigo-900/40 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
                    >
                      <RefreshCcw className="mr-1.5 h-3 w-3" /> Reassign
                    </Button>
                  )}
                  {isReassigning && (
                    <Button 
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsReassigning(false)}
                      className="h-7 text-xs px-3 text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                    >
                      Cancel
                    </Button>
                  )}
                </span>
                
                {isReassigning ? (
                  <div className="flex items-center gap-2">
                    <select 
                      disabled={reassignLoading}
                      onChange={(e) => handleReassign(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                      value=""
                    >
                      <option value="" disabled>Select User...</option>
                      {users.filter(u => u.id !== task.assigned_to).map(u => (
                        <option key={u.id} value={u.id}>{u.full_name}</option>
                      ))}
                    </select>
                    {reassignLoading && <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />}
                  </div>
                ) : (
                  <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                    <div className="h-9 w-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold dark:bg-indigo-900/30 shrink-0">
                      <User className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {task.profiles?.full_name || 'Unassigned'}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {task.profiles?.email || 'N/A'}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <span className="text-sm font-medium text-slate-500 block">Deadline</span>
                <div className={`p-4 rounded-xl border-2 shadow-sm ${
                  isOverdue(task.due_date) && task.status !== 'approved'
                    ? 'border-red-100 bg-red-50 text-red-700 dark:bg-red-950/20'
                    : 'border-indigo-50 bg-indigo-50/50 text-indigo-700 dark:bg-indigo-900/10'
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <Calendar className="h-4 w-4 opacity-70" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Remaining</span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <p className="text-sm font-bold">{formatDate(task.due_date)}</p>
                    <p className="text-lg font-black tracking-tighter">{getCountdown(task.due_date)}</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Dynamic Action Section */}
          {showSubmitForm && profile && (
            <SubmitMOVForm 
              task={task} 
              userId={profile.id} 
              onSuccess={() => fetchTaskData()} 
            />
          )}

          {/* Team Leader Review Section */}
          {(isTeamLeader || isAdmin) && isSubmissionPending && submission && (
            <Card className="p-6 border-amber-200 bg-amber-50/30 dark:border-amber-900/30 dark:bg-amber-950/20">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-full bg-amber-500 flex items-center justify-center text-white">
                  <CheckCircle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Leadership Review</h3>
                  <p className="text-xs text-slate-500">Evaluate the submitted proof and provide remarks.</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-amber-100 dark:border-amber-900/30">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Submitted Proof</p>
                  <a 
                    href={submission.mov_url} 
                    target="_blank" 
                    rel="noreferrer"
                    className="flex items-center gap-2 text-indigo-600 font-bold hover:underline break-all text-sm"
                  >
                    <ExternalLink className="h-4 w-4" />
                    {task.mode_of_verification === 'image' ? 'View Proof Image' : 'Access Submission Link'}
                  </a>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Approval Remarks <span className="text-red-500">*</span></label>
                  <Textarea 
                    placeholder="Provide mandatory feedback/remarks for the task..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button 
                    variant="danger" 
                    className="h-11"
                    onClick={() => handleReview('rejected')}
                    isLoading={actionLoading}
                    disabled={actionLoading}
                  >
                    <XCircle className="mr-2 h-5 w-5" /> Reject
                  </Button>
                  <Button 
                    variant="secondary" 
                    className="h-11"
                    onClick={() => handleReview('approved')}
                    isLoading={actionLoading}
                    disabled={actionLoading}
                  >
                    <CheckCircle className="mr-2 h-5 w-5" /> Approve
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* Completed / Read-Only Remarks State */}
          {task.status === 'approved' && submission && (
            <Card className="p-6 bg-emerald-50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/30">
              <div className="flex items-center gap-3 mb-2 text-emerald-600">
                <CheckCircle className="h-6 w-6" />
                <h3 className="text-lg font-extrabold tracking-tight">Verified Task</h3>
              </div>
              <p className="text-sm text-emerald-600/80 mb-4 font-medium">This task has been successfully approved.</p>
              
              {task.remarks && (
                 <div className="mb-4 bg-white/60 dark:bg-slate-950/40 p-3 rounded-lg border border-emerald-200/50 dark:border-emerald-800/50">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600/60 mb-1">Leadership Remarks</p>
                    <p className="text-sm text-slate-700 dark:text-slate-300 italic">"{task.remarks}"</p>
                 </div>
              )}
              
              <a 
                href={submission.mov_url} 
                target="_blank" 
                rel="noreferrer"
                className="flex items-center justify-center p-3 w-full bg-white dark:bg-slate-900 text-indigo-600 border border-emerald-100 dark:border-emerald-900/30 rounded-xl font-bold hover:bg-emerald-50 transition-colors shadow-sm"
              >
                <FileText className="mr-2 h-4 w-4" /> View Final Proof
              </a>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
