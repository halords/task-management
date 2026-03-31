'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAppStore } from '@/store/useAppStore';

export function useAuth() {
  const supabase = createClient();
  const router = useRouter();
  const { profile, setProfile, isLoading, setIsLoading } = useAppStore();

  useEffect(() => {
    let isMounted = true;

    const getProfile = async () => {
      // Background verify: If we have a profile, don't show the full-page spinner
      if (!profile) {
        setIsLoading(true);
      }
      
      const timeout = setTimeout(() => {
        if (isMounted) setIsLoading(false);
      }, 5000);

      try {
        const { data: { session } } = await supabase.auth.getSession();

        if (session?.user && isMounted) {
          const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (!error && isMounted) {
            setProfile(data);
          }
        } else if (!session && isMounted) {
          // Explicitly not logged in
          setProfile(null);
          router.push('/login');
        }
      } catch (err) {
        console.error('Auth error:', err);
      } finally {
        clearTimeout(timeout);
        if (isMounted) setIsLoading(false);
      }
    };

    getProfile();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        const positiveEvents = ['SIGNED_IN', 'TOKEN_REFRESHED', 'INITIAL_SESSION', 'USER_UPDATED'];
        
        if (positiveEvents.includes(event) && session?.user && isMounted) {
          // If we already have a profile in the store, don't re-fetch unless it's a genuine sign-in or refresh
          if (event === 'SIGNED_IN' || !profile) {
            const { data, error } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .single();
            if (!error && isMounted) setProfile(data);
          }
        } else if (event === 'SIGNED_OUT') {
          if (isMounted) {
            setProfile(null);
            router.push('/login');
          }
        }
      }
    );

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase]); // Only supabase as dependency

  const signOut = async () => {
    try {
      // 1. Initial local clear
      setProfile(null);
      
      // 2. Redirect to the server logout route
      window.location.href = '/api/auth/signout';
    } catch (err) {
      console.error('Sign-out error:', err);
      window.location.href = '/login';
    }
  };

  return { profile, signOut, isLoading };
}
