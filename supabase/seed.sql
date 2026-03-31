-- #############################################################################
-- 1. CLEANUP (Optional)
-- #############################################################################
-- truncate public.profiles, public.tasks, public.submissions, public.notifications cascade;

-- #############################################################################
-- 2. SAMPLE PROFILES
-- #############################################################################
-- NOTE: In practice, these should match IDs from auth.users.
-- We manually insert here to allow testing the dashboard without Auth setup first.

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@taskflow.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Admin User","role":"admin"}', now(), now()),
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'user@taskflow.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"John Doe","role":"user"}', now(), now()),
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sarah@taskflow.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Sarah Smith","role":"user"}', now(), now()),
  ('00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'head@taskflow.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Dept Head HR","role":"department_head"}', now(), now()),
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sup@taskflow.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Supervisor Steve","role":"supervisor"}', now(), now()),
  ('00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lead@taskflow.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Team Lead Lisa","role":"user"}', now(), now()),
  ('00000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'member@taskflow.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Member Mike","role":"user"}', now(), now())
on conflict (id) do nothing;

-- #############################################################################
-- 3. TEAMS & TEAM MEMBERS
-- #############################################################################

-- Add Teams
insert into public.teams (id, name, created_by)
values
  ('10000000-0000-0000-0000-000000000001', 'HR Alpha Team', '00000000-0000-0000-0000-000000000010'),
  ('20000000-0000-0000-0000-000000000001', 'IT Support Squad', '00000000-0000-0000-0000-000000000011')
on conflict (id) do nothing;

-- Add Team Members
insert into public.team_members (team_id, user_id, role_in_team)
values
  -- HR Alpha Team
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000012', 'leader'),
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000013', 'member'),
  -- IT Support Squad
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'leader'), -- John Doe
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003', 'member')  -- Sarah Smith
on conflict do nothing;

-- #############################################################################
-- 4. ACTIVITIES
-- #############################################################################

-- Add Activities Linked to Teams
insert into public.activities (id, title, description, created_by, assigned_team_id, status, start_date, end_date)
values
  ('aa000000-0000-0000-0000-000000000000', 'Annual Employee Review', 'HR department annual review process', '00000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000001', 'ongoing', now(), now() + interval '30 days'),
  ('bb000000-0000-0000-0000-000000000000', 'Server Migration Q3', 'Migrate on-prem servers to cloud', '00000000-0000-0000-0000-000000000011', '20000000-0000-0000-0000-000000000001', 'planned', now() + interval '5 days', now() + interval '45 days')
on conflict (id) do nothing;

-- Update the existing teams' activity_id
UPDATE public.teams SET activity_id = 'aa000000-0000-0000-0000-000000000000' WHERE id = '10000000-0000-0000-0000-000000000001';
UPDATE public.teams SET activity_id = 'bb000000-0000-0000-0000-000000000000' WHERE id = '20000000-0000-0000-0000-000000000001';

-- #############################################################################
-- 5. TASKS
-- #############################################################################

insert into public.tasks (id, title, description, assigned_to, created_by, activity_id, deadline, due_date, mov_type, mode_of_verification, priority, status)
values 
  (
    '11111111-1111-1111-1111-111111111111', 
    'Q1 Financial Audit', 
    'Perform a full audit of all department expenses from Jan to March.', 
    '00000000-0000-0000-0000-000000000002', 
    '00000000-0000-0000-0000-000000000001', 
    'aa000000-0000-0000-0000-000000000000',
    now() + interval '2 days', 
    now() + interval '2 days', 
    'link', 
    'link', 
    'high', 
    'pending'
  ),
  (
    '22222222-2222-2222-2222-222222222222', 
    'Update Website Hero Section', 
    'Redesign the main landing page hero with the new 2026 branding.', 
    '00000000-0000-0000-0000-000000000003', 
    '00000000-0000-0000-0000-000000000001', 
    'bb000000-0000-0000-0000-000000000000',
    now() + interval '5 hours', 
    now() + interval '5 hours', 
    'image', 
    'image', 
    'medium', 
    'in_progress'
  ),
  (
    '33333333-3333-3333-3333-333333333333', 
    'Database Migration', 
    'Migrate legacy data to the new Supabase instance.', 
    '00000000-0000-0000-0000-000000000002', 
    '00000000-0000-0000-0000-000000000001', 
    'bb000000-0000-0000-0000-000000000000',
    now() - interval '1 hour', 
    now() - interval '1 hour', 
    'link', 
    'link', 
    'high', 
    'overdue'
  ),
  (
    '77777777-7777-7777-7777-777777777777', 
    'Draft Review Forms', 
    'Prepare the standard review templates for all departments.', 
    '00000000-0000-0000-0000-000000000012', 
    '00000000-0000-0000-0000-000000000010', 
    'aa000000-0000-0000-0000-000000000000',
    now() + interval '7 days', 
    now() + interval '7 days', 
    'link',
    'link',
    'medium',
    'in_progress'
  ),
  (
    '88888888-8888-8888-8888-888888888888', 
    'Setup AWS Account', 
    'Create the organization AWS account for migration.', 
    '00000000-0000-0000-0000-000000000003', 
    '00000000-0000-0000-0000-000000000011', 
    'bb000000-0000-0000-0000-000000000000',
    now() + interval '3 days', 
    now() + interval '3 days', 
    'image',
    'image',
    'high',
    'pending'
  )
on conflict (id) do nothing;

-- #############################################################################
-- 6. SUBMISSIONS
-- #############################################################################

insert into public.submissions (task_id, user_id, mov_url, status, feedback)
values 
  (
    '11111111-1111-1111-1111-111111111111', 
    '00000000-0000-0000-0000-000000000002', 
    'https://docs.google.com/spreadsheets/d/audit-report', 
    'pending', 
    null
  )
on conflict do nothing;

-- #############################################################################
-- 7. NOTIFICATIONS
-- #############################################################################

insert into public.notifications (user_id, message, type, is_read, related_task_id)
values 
  (
    '00000000-0000-0000-0000-000000000002', 
    'Assignment: Q1 Financial Audit has been assigned to you.', 
    'task_assigned', 
    false, 
    '11111111-1111-1111-1111-111111111111'
  ),
  (
    '00000000-0000-0000-0000-000000000002', 
    'Deadline Warning: Your task is due in 4 hours!', 
    'deadline_warning', 
    false, 
    '33333333-3333-3333-3333-333333333333'
  )
on conflict do nothing;
