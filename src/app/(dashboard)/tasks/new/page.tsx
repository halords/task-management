'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui';
import { Input, Textarea } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Profile, TaskPriority, MOVType } from '@/types';
import { useAuth } from '@/lib/hooks/useAuth';
import { useTeamState } from '@/lib/hooks/useTeamState';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

export default function CreateTaskPage() {
  const router = useRouter();
  const { profile } = useAuth();
  const { isTeamLeader } = useTeamState();
  const supabase = createClient();

  const [users, setUsers] = useState<Profile[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [activityId, setActivityId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [modeOfVerification, setModeOfVerification] = useState<MOVType>('link');

  useEffect(() => {
    // Basic guard: Only admins, supervisors or established Team Leaders can create tasks
    if (profile && !['admin', 'supervisor'].includes(profile.role) && !isTeamLeader) {
      router.push('/dashboard');
    }

    const fetchDropdownData = async () => {
      const [usersRes, actsRes] = await Promise.all([
        supabase.from('profiles').select('*').in('role', ['user', 'supervisor']),
        supabase.from('activities').select('*').in('status', ['planned', 'ongoing'])
      ]);
      
      if (usersRes.data) setUsers(usersRes.data);
      if (actsRes.data) setActivities(actsRes.data);
    };

    fetchDropdownData();
  }, [profile, router, supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!activityId) {
      setError("Please select an activity.");
      return;
    }
    
    setLoading(true);
    setError(null);

    const isoDate = new Date(dueDate).toISOString();

    const { error } = await supabase.from('tasks').insert({
      title,
      description,
      assigned_to: assignedTo || null,
      created_by: profile.id,
      activity_id: activityId,
      due_date: isoDate,
      deadline: isoDate, // Legacy support non-destructive backward compatibility
      mode_of_verification: modeOfVerification,
      mov_type: modeOfVerification, // Legacy support non-destructive backward compatibility
      priority,
      status: 'pending',
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      setSuccess(true);
      setTimeout(() => {
        router.push('/tasks');
        router.refresh();
      }, 1500);
    }
  };

  if (!profile || (!['admin', 'supervisor'].includes(profile.role) && !isTeamLeader)) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Create New Task
        </h1>
        <p className="text-slate-500 dark:text-slate-400">
          Assign a task within a team activity with a specific due date and MOV requirements.
        </p>
      </div>

      <Card className="p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="flex items-center gap-3 rounded-lg bg-red-50 p-4 text-sm font-medium text-red-600 dark:bg-red-900/20 dark:text-red-400 border border-red-100 dark:border-red-900/30">
              <AlertCircle className="h-5 w-5" />
              {error}
            </div>
          )}

          {success && (
            <div className="flex items-center gap-3 rounded-lg bg-emerald-50 p-4 text-sm font-medium text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30">
              <CheckCircle2 className="h-5 w-5" />
              Task created successfully! Redirecting...
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <div className="md:col-span-2">
              <Input
                label="Task Title"
                placeholder="e.g. Q4 Financial Report"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="md:col-span-2">
              <Textarea
                label="Description"
                placeholder="Details about what needs to be done..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block mb-1.5">
                Related Activity <span className="text-red-500">*</span>
              </label>
              <select
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                value={activityId}
                onChange={(e) => setActivityId(e.target.value)}
                required
              >
                <option value="">Select an activity</option>
                {activities.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block mb-1.5">
                Assign To
              </label>
              <select
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                required
              >
                <option value="">Select a user</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.email})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Input
                label="Due Date"
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block mb-1.5">
                Priority
              </label>
              <div className="flex gap-2">
                {(['low', 'medium', 'high'] as TaskPriority[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`flex-1 h-10 rounded-lg border text-xs font-bold uppercase tracking-wider transition-all ${
                      priority === p 
                        ? p === 'high' ? 'bg-red-50 border-red-500 text-red-700 dark:bg-red-900/20' :
                          p === 'medium' ? 'bg-amber-50 border-amber-500 text-amber-700 dark:bg-amber-900/20' :
                          'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-900/20'
                        : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-800'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block mb-1.5">
                Verification Method (MOV)
              </label>
              <div className="flex gap-2">
                {(['image', 'link'] as MOVType[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setModeOfVerification(m)}
                    className={`flex-1 h-10 rounded-lg border text-xs font-bold uppercase tracking-wider transition-all ${
                      modeOfVerification === m
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-400'
                        : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-800'
                    }`}
                  >
                    {m} Proof
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="px-8"
              isLoading={loading}
              disabled={loading || success}
            >
              Create Task
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
