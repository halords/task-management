'use client';

import { useAuth } from '@/lib/hooks/useAuth';
import { 
  User as UserIcon, 
  Mail, 
  Shield, 
  Palette, 
  Bell, 
  Globe,
  Save,
  Lock,
  Camera
} from 'lucide-react';
import { Card, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button, Badge } from '@/components/ui';
import { useState } from 'react';

export default function SettingsPage() {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');

  const tabs = [
    { id: 'profile', name: 'Profile Settings', icon: UserIcon },
    { id: 'security', name: 'Security & Password', icon: Lock },
    { id: 'notifications', name: 'Email Notifications', icon: Bell },
    { id: 'appearance', name: 'Appearance', icon: Palette },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Account Settings</h1>
        <p className="text-slate-500 dark:text-slate-400">Manage your profile, preferences, and organization settings.</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-4">
        {/* Navigation Sidebar */}
        <div className="lg:col-span-1 space-y-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                activeTab === tab.id 
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' 
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/50'
              }`}
            >
              <tab.icon className="h-5 w-5" />
              {tab.name}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <Card className="lg:col-span-3 p-8 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          {activeTab === 'profile' && (
            <div className="space-y-8 animate-in fade-in duration-300">
              <div>
                <CardTitle className="text-2xl mb-1">Public Profile</CardTitle>
                <CardDescription>This information will be displayed to your teammates.</CardDescription>
              </div>

              <div className="flex items-center gap-6 pb-8 border-b border-slate-100 dark:border-slate-800">
                <div className="relative group">
                  <div className="h-24 w-24 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-600 font-bold text-3xl border-2 border-dashed border-indigo-200 dark:border-indigo-800">
                    {profile?.avatar_url ? (
                      <img src={profile.avatar_url} className="h-full w-full object-cover rounded-2xl" />
                    ) : (
                      profile?.full_name?.charAt(0) || 'U'
                    )}
                  </div>
                  <button className="absolute -bottom-2 -right-2 p-2 bg-indigo-600 text-white rounded-lg shadow-lg hover:bg-indigo-700 transition-all opacity-0 group-hover:opacity-100">
                    <Camera className="h-4 w-4" />
                  </button>
                </div>
                <div>
                  <h3 className="font-bold text-lg">{profile?.full_name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="default" className="text-[10px] uppercase font-black">{profile?.role}</Badge>
                    <span className="text-slate-400 text-xs flex items-center gap-1"><Mail className="h-3 w-3" /> {profile?.email}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-4 max-w-xs leading-relaxed uppercase tracking-widest font-medium">ID: {profile?.id}</p>
                </div>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 pt-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Full Name</label>
                  <input
                    type="text"
                    defaultValue={profile?.full_name || ''}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2 text-slate-400 select-none">
                  <label className="text-sm font-bold">Email Address (Managed by Auth)</label>
                  <div className="w-full px-4 py-2.5 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 flex justify-between items-center">
                    {profile?.email}
                    <Badge variant="info">Verified</Badge>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-6 border-t border-slate-100 dark:border-slate-800">
                <Button className="flex items-center gap-2">
                  <Save className="h-4 w-4" /> Save Profile Changes
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-8 animate-in slide-in-from-right-4 duration-300">
              <div>
                <CardTitle className="text-2xl mb-1">Security Settings</CardTitle>
                <CardDescription>Manage your password and platform security preferences.</CardDescription>
              </div>

              <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900/40 rounded-2xl p-6 flex gap-4">
                <Shield className="h-8 w-8 text-amber-600 flex-shrink-0" />
                <div>
                  <h4 className="font-bold text-amber-900 dark:text-amber-400">Two-Factor Authentication</h4>
                  <p className="text-sm text-amber-700/80 dark:text-amber-500/80 mt-1">
                    Your account is currently protected by standard password authentication. For enterprise-grade security, enable 2FA in your identity provider settings.
                  </p>
                </div>
              </div>

              <div className="space-y-4 pt-4">
                <Button variant="outline" className="w-full sm:w-auto">Update Password</Button>
                <Button variant="ghost" className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 w-full sm:w-auto">Delete Account Permanently</Button>
              </div>
            </div>
          )}

          {activeTab !== 'profile' && activeTab !== 'security' && (
            <div className="py-20 text-center opacity-50">
              <Globe className="h-12 w-12 mx-auto mb-4" />
              <p className="font-medium text-slate-500">{tabs.find(t => t.id === activeTab)?.name} coming soon...</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
