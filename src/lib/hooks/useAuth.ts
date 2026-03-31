'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAppStore } from '@/store/useAppStore';

export function useAuth() {
  const supabase = createClient();
  const router = useRouter();
  const { profile, setProfile, isLoading, setIsLoading, hasHydrated } = useAppStore();

  useEffect(() => {
    let isMounted = true;

    const getProfile = async () => {
      // Only show global loading if we don't have a profile yet AND we haven't hydrated
      // If we have a profile (even if stale), we show the UI immediately and verify in background
      if (!profile && !hasHydrated) {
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
        } else if (!session && isMounted && hasHydrated) {
          // Only redirect if we are SURE there is no session (hydrated)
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

    // Only run the intensive profile check once or when hydration completes
    if (hasHydrated || !profile) {
      getProfile();
    }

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
  }, [supabase, hasHydrated, router]); // Remove profile from here to prevent infinite check loops, but use hasHydrated as trigger

  // Real-time update for profile changes (role, etc)
  useEffect(() => {
    if (!profile?.id) return;

    const channel = supabase
      .channel(`profile-updates-${profile.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${profile.id}`,
        },
        (payload) => {
          console.log('Real-time profile update received:', payload.new);
          setProfile(payload.new as any);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, profile?.id, setProfile]);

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
