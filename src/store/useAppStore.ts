import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Profile, Task, Notification } from '@/types';

interface AppState {
  profile: Profile | null;
  tasks: Task[];
  notifications: Notification[];
  isLoading: boolean;
  isMobileMenuOpen: boolean;
  hasHydrated: boolean;
  
  // Actions
  setProfile: (profile: Profile | null) => void;
  setTasks: (tasks: Task[]) => void;
  updateTask: (taskId: string, updates: Partial<Task>) => void;
  setNotifications: (notifications: Notification[]) => void;
  addNotification: (notification: Notification) => void;
  markNotificationRead: (notificationId: string) => void;
  setIsLoading: (isLoading: boolean) => void;
  setIsMobileMenuOpen: (isOpen: boolean) => void;
  setHasHydrated: (hasHydrated: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      profile: null,
      tasks: [],
      notifications: [],
      isLoading: false,
      isMobileMenuOpen: false,
      hasHydrated: false,

      setProfile: (profile) => set({ profile }),
      setTasks: (tasks) => set({ tasks }),
      updateTask: (taskId, updates) => 
        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === taskId ? { ...t, ...updates } : t)),
        })),
      setNotifications: (notifications) => set({ notifications }),
      addNotification: (notification) => 
        set((state) => ({
          notifications: [notification, ...state.notifications],
        })),
      markNotificationRead: (notificationId) =>
        set((state) => ({
          notifications: state.notifications.map((n) => 
            n.id === notificationId ? { ...n, is_read: true } : n
          ),
        })),
      setIsLoading: (isLoading) => set({ isLoading }),
      setIsMobileMenuOpen: (isMobileMenuOpen) => set({ isMobileMenuOpen }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
    }),
    {
      name: 'taskflow-auth-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        profile: state.profile,
        tasks: state.tasks,
      }), // Only persist profile and tasks
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
