'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui';
import { Input, Textarea } from '@/components/ui';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/lib/hooks/useAuth';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

export default function CreateActivityPage() {
  const router = useRouter();
  const { profile } = useAuth();
  const supabase = createClient();

  // We fetch candidates for team leader (supervisors, users) and members
  const [personnel, setPersonnel] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [teamLeader, setTeamLeader] = useState('');
  const [members, setMembers] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    // Basic guard: Only department heads or admins create activities
    if (profile && !['admin', 'department_head'].includes(profile.role)) {
      router.push('/dashboard');
    }

    const fetchUsers = async () => {
      // Exclude admin and department_head from being team leaders or members
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .in('role', ['user', 'supervisor']);
      
      if (data) setPersonnel(data);
    };

    fetchUsers();
  }, [profile, router, supabase]);

  const toggleMember = (userId: string) => {
    setMembers(prev => 
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!teamLeader) {
      setError("Please select a valid Team Leader.");
      return;
    }
    
    setLoading(true);
    setError(null);

    try {
      // 1. Create the Activity first
      const { data: activityData, error: actError } = await supabase.from('activities').insert({
        title,
        description,
        created_by: profile.id,
        status: 'planned',
        start_date: startDate ? new Date(startDate).toISOString() : null,
        end_date: endDate ? new Date(endDate).toISOString() : null
      }).select().single();

      if (actError) throw actError;

      // 2. Create the Team linking to this Activity
      const { data: teamData, error: teamError } = await supabase.from('teams').insert({
        name: `${title} Team`,
        activity_id: activityData.id,
        created_by: profile.id
      }).select().single();

      if (teamError) throw teamError;

      // 3. Update the Activity with the assigned_team_id
      await supabase.from('activities').update({
        assigned_team_id: teamData.id
      }).eq('id', activityData.id);

      // 4. Create Team Members (Leader + standard members)
      const teamInsertions = [
        { team_id: teamData.id, user_id: teamLeader, role_in_team: 'leader' },
        ...members.filter(m => m !== teamLeader).map(m => ({
          team_id: teamData.id, user_id: m, role_in_team: 'member'
        }))
      ];

      const { error: membersError } = await supabase.from('team_members').insert(teamInsertions);
      if (membersError) throw membersError;

      setSuccess(true);
      setTimeout(() => {
        router.push('/activities');
        router.refresh();
      }, 1500);

    } catch (err: any) {
      setError(err.message || 'Failed to create activity and assign teams.');
      setLoading(false);
    }
  };

  if (!profile || !['admin', 'department_head'].includes(profile.role)) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Create New Activity
        </h1>
        <p className="text-slate-500 dark:text-slate-400">
          Establish an overarching activity and construct the designated team.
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
              Activity and Team successfully provisioned!
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <div className="md:col-span-2">
              <Input
                label="Activity Name"
                placeholder="e.g. Server Infrastructure Upgrade"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="md:col-span-2">
              <Textarea
                label="Description"
                placeholder="High-level details about the objective..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>

            <div>
              <Input
                label="Start Date"
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            
            <div>
              <Input
                label="End Date (Optional)"
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            <div className="md:col-span-2 pt-4 border-t border-slate-100 dark:border-slate-800">
              <h3 className="font-semibold text-lg mb-4 text-slate-900 dark:text-white">Team Assignment</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block mb-1.5">
                    Team Leader <span className="text-red-500">*</span>
                  </label>
                  <select
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                    value={teamLeader}
                    onChange={(e) => setTeamLeader(e.target.value)}
                    required
                  >
                    <option value="">Select a Leader...</option>
                    {personnel.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name} ({p.role})
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-slate-500 mt-1">
                    Team leaders are responsible for creating executing tasks for the scope of this activity.
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block mb-1.5">
                    Initial Team Members (Optional)
                  </label>
                  <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 p-2 space-y-1 bg-slate-50 dark:bg-slate-950/50">
                    {personnel.filter(p => p.id !== teamLeader).map(p => (
                      <label key={p.id} className="flex items-center gap-3 p-2 hover:bg-white dark:hover:bg-slate-900 rounded-md cursor-pointer transition-colors">
                        <input
                          type="checkbox"
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          checked={members.includes(p.id)}
                          onChange={() => toggleMember(p.id)}
                        />
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                          {p.full_name} <span className="text-xs text-slate-500 font-normal">({p.role})</span>
                        </span>
                      </label>
                    ))}
                    {personnel.length <= 1 && (
                      <div className="p-4 text-center text-sm text-slate-500">No other users available to assign.</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-100 dark:border-slate-800">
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
              Create Activity & Team
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
