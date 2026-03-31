-- Create pg_net extension if not exists to allow making HTTP requests from Postgres
CREATE EXTENSION IF NOT EXISTS pg_net;
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Remove existing cron job if it exists
DO $$
BEGIN
  PERFORM cron.unschedule('invoke-scheduled-tasks');
EXCEPTION
  WHEN OTHERS THEN
    -- Ignore error if the job doesn't exist
END $$;

-- Schedule the edge function to run every 15 minutes
-- Replace your-project-ref with your actual Supabase project reference
-- Replace your-service-role-key with your actual service role key
SELECT cron.schedule(
  'invoke-scheduled-tasks',
  '*/15 * * * *',
  $$
    SELECT net.http_post(
      url:='https://qzedoqqevukiyqcevzsb.supabase.co/functions/v1/scheduled-tasks',
      headers:='{"Content-Type": "application/json", "Authorization": "Bearer ' || current_setting('app.settings.service_role_key', true) || '"}'::jsonb
    ) as request_id;
  $$
);

-- Note: The above URL should match your Nextjs NEXT_PUBLIC_SUPABASE_URL.
-- Nextjs NEXT_PUBLIC_SUPABASE_URL=https://qzedoqqevukiyqcevzsb.supabase.co
