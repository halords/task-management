-- #############################################################################
-- 1. EXTENSIONS
-- #############################################################################
create extension if not exists "uuid-ossp";

-- #############################################################################
-- 2. TABLES
-- #############################################################################

-- profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text not null,
  full_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz default now()
);

-- tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  deadline timestamptz not null,
  mov_type text not null check (mov_type in ('image', 'link')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'pending' check (status in ('pending','in_progress','submitted','approved','rejected','overdue')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- submissions
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references public.tasks(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  mov_url text not null,
  submitted_at timestamptz default now(),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  feedback text
);

-- notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  message text not null,
  type text not null check (type in ('task_assigned', 'deadline_warning', 'deadline_due', 'task_submitted', 'task_approved', 'task_rejected')),
  is_read boolean default false,
  related_task_id uuid references public.tasks(id) on delete cascade,
  created_at timestamptz default now()
);

-- activity_log (audit trail)
create table if not exists public.activity_log (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references public.tasks(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  metadata jsonb,
  created_at timestamptz default now()
);

-- #############################################################################
-- 3. UPDATED_AT TRIGGER
-- #############################################################################
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

DROP TRIGGER IF EXISTS set_updated_at ON public.tasks;
CREATE TRIGGER set_updated_at
BEFORE UPDATE ON public.tasks
FOR EACH ROW
EXECUTE PROCEDURE public.handle_updated_at();

-- #############################################################################
-- 4. PROFILE TRIGGER ON AUTH.USER CREATE
-- #############################################################################
-- Handle profile creation on user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, role)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url',
    coalesce(new.raw_user_meta_data->>'role', 'user')
  );
  return new;
end;
$$ language plpgsql security definer;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- #############################################################################
-- 5. MIGRATIONS: ACTIVITIES, TEAMS, TASKS
-- #############################################################################

-- Expand roles
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role in ('admin', 'user', 'department_head', 'supervisor'));

-- Create Activities
CREATE TABLE IF NOT EXISTS public.activities (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    description text,
    created_by uuid references public.profiles(id) on delete cascade,
    assigned_team_id uuid, -- FK added below
    status text not null default 'planned' check (status in ('planned', 'ongoing', 'completed')),
    start_date timestamptz,
    end_date timestamptz,
    created_at timestamptz default now()
);

-- Create Teams
CREATE TABLE IF NOT EXISTS public.teams (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    activity_id uuid references public.activities(id) on delete cascade,
    created_by uuid references public.profiles(id) on delete set null
);

-- Create Team Members
CREATE TABLE IF NOT EXISTS public.team_members (
    id uuid primary key default gen_random_uuid(),
    team_id uuid references public.teams(id) on delete cascade,
    user_id uuid references public.profiles(id) on delete cascade,
    role_in_team text not null check (role_in_team in ('leader', 'member'))
);

-- Add Activity FK
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name='fk_assigned_team' AND table_name='activities'
    ) THEN
        ALTER TABLE public.activities ADD CONSTRAINT fk_assigned_team FOREIGN KEY (assigned_team_id) REFERENCES public.teams(id) on delete set null;
    END IF; 
END $$;

-- Enhance Tasks
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS activity_id uuid references public.activities(id) on delete cascade;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS mode_of_verification text;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS due_date timestamptz;

-- Expand Status Constraints
ALTER TABLE public.tasks DROP CONSTRAINT IF EXISTS tasks_status_check;
ALTER TABLE public.tasks ADD CONSTRAINT tasks_status_check CHECK (status in ('pending','in_progress','completed','submitted','approved','rejected','overdue'));

-- Map values
UPDATE public.tasks SET due_date = deadline WHERE due_date IS NULL;
UPDATE public.tasks SET mode_of_verification = mov_type WHERE mode_of_verification IS NULL;

-- Ensure legacy tasks have an activity before setting NOT NULL
DO $$ 
DECLARE
    legacy_activity_id uuid;
    admin_user_id uuid;
BEGIN
    SELECT id INTO admin_user_id FROM public.profiles WHERE role = 'admin' LIMIT 1;
    IF EXISTS (SELECT 1 FROM public.tasks WHERE activity_id IS NULL) THEN
        INSERT INTO public.activities (title, description, created_by, status)
        VALUES ('Legacy Migration Activity', 'Auto-generated for legacy tasks without an activity.', admin_user_id, 'completed')
        RETURNING id INTO legacy_activity_id;
        
        UPDATE public.tasks SET activity_id = legacy_activity_id WHERE activity_id IS NULL;
    END IF;
END $$;

ALTER TABLE public.tasks ALTER COLUMN activity_id SET NOT NULL;

-- 5.6 Add updated_at columns & triggers to new tables
ALTER TABLE public.activities ADD COLUMN IF NOT EXISTS updated_at timestamptz default now();
DROP TRIGGER IF EXISTS set_updated_at ON public.activities;
CREATE TRIGGER set_updated_at
BEFORE UPDATE ON public.activities
FOR EACH ROW
EXECUTE PROCEDURE public.handle_updated_at();

ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS updated_at timestamptz default now();
DROP TRIGGER IF EXISTS set_updated_at ON public.teams;
CREATE TRIGGER set_updated_at
BEFORE UPDATE ON public.teams
FOR EACH ROW
EXECUTE PROCEDURE public.handle_updated_at();
-- #############################################################################
-- 6. VIEWS (REPORTING & ANALYTICS)
-- #############################################################################

CREATE OR REPLACE VIEW public.activity_progress_view AS
SELECT 
    a.id AS activity_id,
    a.title AS activity_title,
    a.status AS activity_status,
    COUNT(t.id) AS total_tasks,
    COUNT(t.id) FILTER (WHERE t.status = 'completed') AS completed_tasks,
    CASE 
        WHEN COUNT(t.id) = 0 THEN 0 
        ELSE (COUNT(t.id) FILTER (WHERE t.status = 'completed') * 100.0 / COUNT(t.id)) 
    END AS completion_percentage
FROM public.activities a
LEFT JOIN public.tasks t ON a.id = t.activity_id
GROUP BY a.id, a.title, a.status;

CREATE OR REPLACE VIEW public.user_task_completion_view AS
SELECT 
    p.id AS user_id,
    p.full_name,
    COUNT(t.id) AS assigned_tasks,
    COUNT(t.id) FILTER (WHERE t.status = 'completed') AS completed_tasks
FROM public.profiles p
LEFT JOIN public.tasks t ON p.id = t.assigned_to
GROUP BY p.id, p.full_name;

CREATE OR REPLACE VIEW public.overdue_tasks_view AS
SELECT 
    t.id AS task_id,
    t.title AS task_title,
    t.due_date,
    p.full_name AS assigned_to_name,
    a.title AS activity_title
FROM public.tasks t
LEFT JOIN public.profiles p ON t.assigned_to = p.id
LEFT JOIN public.activities a ON t.activity_id = a.id
WHERE t.status NOT IN ('completed', 'submitted', 'approved') 
  AND (t.due_date < NOW() OR t.deadline < NOW());

-- #############################################################################
-- 7. SYSTEM AUDIT LOGS
-- #############################################################################

CREATE TABLE IF NOT EXISTS public.system_logs (
    id uuid primary key default gen_random_uuid(),
    actor_id uuid references public.profiles(id) on delete set null,
    action text not null,
    entity_type text not null,
    entity_id uuid,
    old_data jsonb,
    new_data jsonb,
    created_at timestamptz default now()
);

CREATE OR REPLACE FUNCTION public.audit_log_trigger()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.system_logs (actor_id, action, entity_type, entity_id, old_data, new_data)
    VALUES (
        auth.uid(), 
        TG_OP,
        TG_TABLE_NAME,
        COALESCE(NEW.id, OLD.id),
        CASE WHEN TG_OP IN ('DELETE', 'UPDATE') THEN row_to_json(OLD) ELSE NULL END,
        CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN row_to_json(NEW) ELSE NULL END
    );
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS audit_profiles ON public.profiles;
CREATE TRIGGER audit_profiles AFTER INSERT OR UPDATE OR DELETE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

DROP TRIGGER IF EXISTS audit_tasks ON public.tasks;
CREATE TRIGGER audit_tasks AFTER INSERT OR UPDATE OR DELETE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

DROP TRIGGER IF EXISTS audit_activities ON public.activities;
CREATE TRIGGER audit_activities AFTER INSERT OR UPDATE OR DELETE ON public.activities FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

DROP TRIGGER IF EXISTS audit_teams ON public.teams;
CREATE TRIGGER audit_teams AFTER INSERT OR UPDATE OR DELETE ON public.teams FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

-- #############################################################################
-- 8. TASK LIFECYCLE & OVERDUE LOCKS
-- #############################################################################

ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS remarks text;

DROP TRIGGER IF EXISTS trigger_enforce_overdue ON public.tasks;
DROP FUNCTION IF EXISTS public.enforce_overdue_status();

-- #############################################################################
-- 9. REALTIME CONFIGURATION
-- #############################################################################
-- Enable realtime for the profiles table to support instant sidebar/role updates
-- NOTE: If applying manually, run this in the Supabase SQL Editor.
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;

