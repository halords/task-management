export type UserRole = 'admin' | 'user' | 'department_head' | 'supervisor';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
}

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'submitted' | 'approved' | 'rejected' | 'overdue';
export type TaskPriority = 'low' | 'medium' | 'high';
export type MOVType = 'image' | 'link';

export interface Task {
  id: string;
  title: string;
  description: string | null;
  assigned_to: string | null;
  created_by: string | null;
  activity_id: string;
  deadline: string;
  due_date: string;
  mov_type: MOVType;
  mode_of_verification: string;
  priority: TaskPriority;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
  remarks?: string;
  profiles?: Profile; // Assigned user details
  submissions?: any[];
}

export type SubmissionStatus = 'pending' | 'approved' | 'rejected';

export interface Submission {
  id: string;
  task_id: string;
  user_id: string;
  mov_url: string;
  submitted_at: string;
  status: SubmissionStatus;
  feedback: string | null;
  tasks?: Task;
  profiles?: Profile;
}

export type NotificationType = 
  | 'task_assigned' 
  | 'deadline_warning' 
  | 'deadline_due' 
  | 'task_submitted' 
  | 'task_approved' 
  | 'task_rejected';

export interface Notification {
  id: string;
  user_id: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  related_task_id: string | null;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  task_id: string;
  actor_id: string | null;
  action: string;
  metadata: Record<string, any> | null;
  created_at: string;
  profiles?: Profile;
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  role_in_team: 'leader' | 'member';
  profiles?: Profile;
}

export interface Team {
  id: string;
  name: string;
  activity_id: string;
  created_by: string | null;
  team_members?: TeamMember[];
}

export interface Activity {
  id: string;
  title: string;
  description: string | null;
  created_by: string | null;
  assigned_team_id: string | null;
  status: 'planned' | 'ongoing' | 'completed';
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  teams?: Team; // For the one-to-one relationship from activity to team
  profiles?: Profile; // creator
  tasks?: Task[]; // Nested tasks under this activity
}

export interface SystemLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_data: any;
  new_data: any;
  created_at: string;
  profiles?: Profile; // The actor who triggered the log
}
