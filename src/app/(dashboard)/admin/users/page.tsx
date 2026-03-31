'use client';

import { useAuth } from '@/lib/hooks/useAuth';
import { createClient } from '@/lib/supabase/client';
import { 
  Users, 
  ShieldCheck, 
  User as UserIcon,
  Search,
  MoreVertical,
  Mail,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge, Button } from '@/components/ui';
import { formatDate } from '@/lib/utils/formatDate';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';

interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
}

export default function UserManagementPage() {
  const { profile: currentUser, isLoading: authLoading } = useAuth();
  const supabase = createClient();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchProfiles = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProfiles(data || []);
    } catch (err) {
      console.error('Error fetching profiles:', err);
    } finally {
      setIsLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    if (currentUser?.role === 'admin') {
      fetchProfiles();
    }
  }, [currentUser, fetchProfiles]);

  const toggleRole = async (targetProfile: Profile, newRole: string) => {
    // Prevent self-demotion
    if (targetProfile.id === currentUser?.id && newRole !== 'admin') {
      alert('You cannot demote yourself from admin status.');
      return;
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', targetProfile.id);

      if (error) throw error;
      fetchProfiles();
    } catch (err) {
      console.error('Error updating role:', err);
      alert('Failed to update user role.');
    }
  };

  // Guard: Admins only
  if (authLoading || !currentUser) {
    return <div className="flex justify-center items-center h-[60vh]"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div></div>;
  }

  if (currentUser?.role !== 'admin') {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center text-center">
        <AlertCircle className="h-16 w-16 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Access Denied</h2>
        <p className="text-slate-500 mt-2">You do not have permission to view team management.</p>
        <Link href="/dashboard">
          <Button className="mt-6">Return to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const filteredProfiles = profiles.filter(p => 
    p.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">User Management</h1>
          <p className="text-slate-500 mt-1">Manage user roles and team access permissions</p>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => fetchProfiles()}
            className="flex items-center gap-2"
          >
            Refresh List
          </Button>
          <div className="flex items-center gap-2 text-sm text-slate-500 bg-slate-100 dark:bg-slate-800 px-4 py-2 rounded-full font-medium">
            <Users className="h-4 w-4" />
            {profiles.length} Members Total
          </div>
        </div>
      </div>

      <Card className="p-4 bg-slate-50/50 dark:bg-slate-900/50 border-none">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search members by name or email..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             {[1, 2, 3, 4].map(i => (
               <Card key={i} className="p-6 h-32 animate-pulse bg-slate-50 dark:bg-slate-900/50">
                 <div />
               </Card>
             ))}
          </div>
        ) : filteredProfiles.length > 0 ? (
          filteredProfiles.map((user) => (
            <Card key={user.id} className={`p-6 hover:shadow-lg transition-all border group ${
              user.id === currentUser?.id 
              ? 'border-indigo-200 bg-indigo-50/10 dark:border-indigo-900/40 dark:bg-indigo-950/20' 
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950'
            }`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xl uppercase shadow-inner border border-indigo-100 dark:border-indigo-900/40">
                    {user.avatar_url ? (
                      <img src={user.avatar_url} alt={user.full_name} className="h-full w-full object-cover rounded-2xl" />
                    ) : (
                      user.full_name?.charAt(0) || 'U'
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-lg text-slate-900 dark:text-white leading-tight">
                        {user.full_name} {user.id === currentUser?.id && <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 dark:bg-indigo-900/40 dark:text-indigo-400 px-2 py-0.5 rounded-full ml-1">You</span>}
                      </h3>
                      <Badge variant={user.role === 'admin' ? 'default' : 'info'} className={user.role === 'admin' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}>
                        {user.role === 'admin' ? <ShieldCheck className="h-3 w-3 mr-1" /> : <UserIcon className="h-3 w-3 mr-1" />}
                        {user.role}
                      </Badge>
                    </div>
                    <div className="flex flex-col gap-1 mt-2">
                      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                        <Mail className="h-3.5 w-3.5" /> {user.email}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <Calendar className="h-3 w-3" /> Joined {formatDate(user.created_at)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 border-t md:border-t-0 pt-4 md:pt-0">
                  <select
                    className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950"
                    value={user.role}
                    onChange={(e) => toggleRole(user, e.target.value)}
                    disabled={user.id === currentUser?.id}
                  >
                    <option value="user">User</option>
                    <option value="supervisor">Supervisor</option>
                    <option value="department_head">Department Head</option>
                    <option value="admin">Admin</option>
                  </select>
                  <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:text-slate-600">
                    <MoreVertical className="h-5 w-5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))
        ) : (
          <div className="py-24 text-center bg-white dark:bg-slate-950 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
            <Users className="h-16 w-16 text-slate-200 dark:text-slate-800 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Build Your Team</h3>
            <p className="max-w-md mx-auto text-slate-500 mt-2">
              It looks like you're the first one here! Once other members sign up, you'll be able to manage their roles and assign tasks to them here.
            </p>
            <Button variant="outline" className="mt-6" onClick={() => fetchProfiles()}>
              Refresh Team List
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
