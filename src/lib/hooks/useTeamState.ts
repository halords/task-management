'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from './useAuth';

export function useTeamState() {
  const supabase = createClient();
  const { profile } = useAuth();
  const [isTeamLeader, setIsTeamLeader] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.id) {
       setLoading(false);
       return;
    }

    const checkLeaderStatus = async () => {
      try {
        const { data, error } = await supabase
          .from('team_members')
          .select('id')
          .eq('user_id', profile.id)
          .eq('role_in_team', 'leader')
          .limit(1);

        if (error) throw error;
        setIsTeamLeader(data && data.length > 0);
      } catch (err) {
        console.error('Error checking team leader status:', err);
      } finally {
        setLoading(false);
      }
    };

    checkLeaderStatus();
  }, [supabase, profile?.id]);

  return { isTeamLeader, loading };
}
