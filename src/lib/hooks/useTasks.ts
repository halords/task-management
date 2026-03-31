'use client';

import { useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAppStore } from '@/store/useAppStore';
import { Task } from '@/types';

export function useTasks() {
  const supabase = createClient();
  const { tasks, setTasks, profile } = useAppStore();

  const fetchTasks = useCallback(async () => {
    if (!profile?.id) return;

    try {
      const query = supabase
        .from('tasks')
        .select('*, profiles!tasks_assigned_to_fkey(full_name, avatar_url), submissions(mov_url, status, submitted_at)')
        .order('created_at', { ascending: false });

      const { data, error } = await query;
      if (error) throw error;
      setTasks(data as any[]);
    } catch (err) {
      console.error('Error fetching tasks:', err);
    }
  }, [supabase, profile?.id, profile?.role, setTasks]);

  useEffect(() => {
    if (!profile?.id) return;
    
    // Only fetch if we don't have tasks yet or if we specifically need to
    fetchTasks();

    const channel = supabase
      .channel(`tasks-realtime-${profile.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks' },
        () => {
          fetchTasks();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, profile?.id]); // Strictly only run when user ID changes

  const deleteTask = async (id: string) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchTasks();
      return { success: true };
    } catch (err) {
      console.error('Delete task error:', err);
      return { success: false, error: err };
    }
  };

  const updateTaskStatus = async (id: string, status: string) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ status })
        .eq('id', id);

      if (error) throw error;
      fetchTasks();
      return { success: true };
    } catch (err) {
      console.error('Update status error:', err);
      return { success: false, error: err };
    }
  };

  return { tasks, refresh: fetchTasks, deleteTask, updateTaskStatus };
}
