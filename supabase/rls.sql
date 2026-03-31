-- #############################################################################
-- 1. ENABLE RLS
-- #############################################################################
alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.submissions enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_log enable row level security;
alter table public.activities enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;

-- #############################################################################
-- 2. POLICIES
-- #############################################################################

-- PROFILES
DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
create policy "Public profiles are viewable by everyone." on public.profiles for select using (true);

DROP POLICY IF EXISTS "Users can update own profile." ON public.profiles;
create policy "Users can update own profile." on public.profiles for update using (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can update any profile." ON public.profiles;
create policy "Admins can update any profile." on public.profiles for update using (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
);

-- ACTIVITIES
DROP POLICY IF EXISTS "Admins have full access to activities" ON public.activities;
create policy "Admins have full access to activities" on public.activities
  for all using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

DROP POLICY IF EXISTS "Supervisors have full access to activities they own" ON public.activities;
create policy "Supervisors have full access to activities they own" on public.activities
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'supervisor') 
    and created_by = auth.uid()
  );

DROP POLICY IF EXISTS "Department Heads access activities they created or by supervisors" ON public.activities;
create policy "Department Heads access activities they created or by supervisors" on public.activities
  for select using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'department_head') 
    and (created_by = auth.uid() or created_by in (select id from public.profiles where role = 'supervisor'))
  );

DROP POLICY IF EXISTS "Department Heads can alter activities they created" ON public.activities;
create policy "Department Heads can alter activities they created" on public.activities
  for update using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'department_head') 
    and created_by = auth.uid()
  );

-- TASKS
DROP POLICY IF EXISTS "Admins can do everything with tasks" ON public.tasks;
create policy "Admins can do everything with tasks" on public.tasks
  for all using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

DROP POLICY IF EXISTS "Supervisors have full control over tasks under their activities" ON public.tasks;
create policy "Supervisors have full control over tasks under their activities" on public.tasks
  for all using (
    exists (select 1 from public.activities a where a.id = activity_id and a.created_by = auth.uid())
    and exists (select 1 from public.profiles where id = auth.uid() and role = 'supervisor')
  );

DROP POLICY IF EXISTS "Department Heads read-only access to tasks unless creator" ON public.tasks;
create policy "Department Heads read-only access to tasks unless creator" on public.tasks
  for select using (exists (select 1 from public.profiles where id = auth.uid() and role = 'department_head'));

DROP POLICY IF EXISTS "Department Heads can manage tasks they created" ON public.tasks;
create policy "Department Heads can manage tasks they created" on public.tasks
  for all using (
      created_by = auth.uid() 
      and exists (select 1 from public.profiles where id = auth.uid() and role = 'department_head')
  );

DROP POLICY IF EXISTS "Users can view assigned tasks" ON public.tasks;
create policy "Users can view assigned tasks" on public.tasks
  for select using (assigned_to = auth.uid());

DROP POLICY IF EXISTS "Users can update their assigned tasks status" ON public.tasks;
create policy "Users can update their assigned tasks status" on public.tasks
  for update using (assigned_to = auth.uid())
  with check (assigned_to = auth.uid());

DROP POLICY IF EXISTS "Team leaders can view all tasks under their team's activity" ON public.tasks;
create policy "Team leaders can view all tasks under their team's activity" on public.tasks
  for select using (
      exists (
          select 1 from public.team_members tm
          join public.teams t on t.id = tm.team_id
          where tm.user_id = auth.uid() and tm.role_in_team = 'leader'
          and t.activity_id = public.tasks.activity_id
      )
  );

-- TEAMS & TEAM MEMBERS (Basic Policies based on requirements)
DROP POLICY IF EXISTS "Admins have full access to teams" ON public.teams;
create policy "Admins have full access to teams" on public.teams
  for all using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

DROP POLICY IF EXISTS "Everyone can select teams" ON public.teams;
create policy "Everyone can select teams" on public.teams for select using (true);

DROP POLICY IF EXISTS "Admins have full access to team members" ON public.team_members;
create policy "Admins have full access to team members" on public.team_members
  for all using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

DROP POLICY IF EXISTS "Everyone can select team members" ON public.team_members;
create policy "Everyone can select team members" on public.team_members for select using (true);

-- SUBMISSIONS, NOTIFICATIONS, ACTIVITY LOG (Preserving simplified ones)
DROP POLICY IF EXISTS "Submissions select" ON public.submissions;
create policy "Submissions select" on public.submissions for select using (user_id = auth.uid() or exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

DROP POLICY IF EXISTS "Submissions insert" ON public.submissions;
create policy "Submissions insert" on public.submissions for insert with check (user_id = auth.uid() and exists (select 1 from public.tasks where id = task_id and assigned_to = auth.uid()));

DROP POLICY IF EXISTS "Submissions update admin" ON public.submissions;
create policy "Submissions update admin" on public.submissions for update using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

DROP POLICY IF EXISTS "Notifications select" ON public.notifications;
create policy "Notifications select" on public.notifications for select using (user_id = auth.uid());

DROP POLICY IF EXISTS "Notifications update" ON public.notifications;
create policy "Notifications update" on public.notifications for update using (user_id = auth.uid());

DROP POLICY IF EXISTS "Activity admin select" ON public.activity_log;
create policy "Activity admin select" on public.activity_log for select using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

DROP POLICY IF EXISTS "Activity user select" ON public.activity_log;
create policy "Activity user select" on public.activity_log for select using (task_id in (select id from public.tasks where assigned_to = auth.uid()));

-- SYSTEM LOGS (AUDIT TRAIL)
alter table public.system_logs enable row level security;

DROP POLICY IF EXISTS "Admins have full read access to system_logs" ON public.system_logs;
create policy "Admins have full read access to system_logs" on public.system_logs
  for select using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

-- #############################################################################
-- 3. TASK MUTATION GUARD TRIGGERS
-- #############################################################################

CREATE OR REPLACE FUNCTION public.restrict_user_task_updates() RETURNS trigger AS $$
DECLARE
  v_user_role text;
  v_is_team_leader boolean;
BEGIN
  -- Get user role
  SELECT role INTO v_user_role FROM public.profiles WHERE id = auth.uid();
  
  -- Check if they are a team leader for this task's activity
  SELECT exists (
      SELECT 1 FROM public.team_members tm
      JOIN public.teams t ON t.id = tm.team_id
      WHERE tm.user_id = auth.uid() AND tm.role_in_team = 'leader' AND t.activity_id = NEW.activity_id
  ) INTO v_is_team_leader;

  -- Admin or Supervisor pass
  IF v_user_role IN ('admin', 'supervisor') THEN
      RETURN NEW;
  END IF;

  -- If regular user (assigned_to) and NOT a team leader, restricted
  IF NEW.assigned_to = auth.uid() AND NOT v_is_team_leader THEN
      IF NEW.remarks IS DISTINCT FROM OLD.remarks THEN
          RAISE EXCEPTION 'Users cannot modify remarks.';
      END IF;
      IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
          RAISE EXCEPTION 'Users cannot approve tasks.';
      END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_restrict_user_updates ON public.tasks;
CREATE TRIGGER trigger_restrict_user_updates 
BEFORE UPDATE ON public.tasks 
FOR EACH ROW EXECUTE FUNCTION public.restrict_user_task_updates();
