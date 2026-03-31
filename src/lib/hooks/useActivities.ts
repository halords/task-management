'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from './useAuth';
import { Activity } from '@/types';

export function useActivities() {
  const supabase = createClient();
  const { profile } = useAuth();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchActivities = useCallback(async () => {
    if (!profile?.id) return;

    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('activities')
        .select(`
          *,
          profiles!activities_created_by_fkey(id, full_name, avatar_url),
          teams!fk_assigned_team(
            id,
            name,
            team_members(
              id,
              role_in_team,
              user_id,
              profiles(id, full_name, avatar_url, email)
            )
          ),
          tasks(
            *,
            profiles!tasks_assigned_to_fkey(full_name, avatar_url),
            submissions(mov_url, status)
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setActivities(data as unknown as Activity[]);
    } catch (err) {
      console.error('Error fetching activities:', err);
    } finally {
      setIsLoading(false);
    }
  }, [supabase, profile?.id]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  return { activities, isLoading, refresh: fetchActivities };
}
