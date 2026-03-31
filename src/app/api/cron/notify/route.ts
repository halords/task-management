import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Note: Use the service role key for cron jobs to bypass RLS
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}` && process.env.NODE_ENV === 'production') {
    return new Response('Unauthorized', { status: 401 });
  }

  try {
    const now = new Date();
    const fourHoursFromNow = new Date(now.getTime() + 4 * 60 * 60 * 1000);

    // 1. Find tasks due within the next 4 hours that haven't been notified yet
    // For simplicity, we'll check tasks where status is pending/in_progress/rejected
    const { data: upcomingTasks, error: fetchError } = await supabase
      .from('tasks')
      .select('*')
      .in('status', ['pending', 'in_progress', 'rejected'])
      .gt('due_date', now.toISOString())
      .lt('due_date', fourHoursFromNow.toISOString());

    if (fetchError) throw fetchError;

    const notifications = [];

    for (const task of upcomingTasks || []) {
      // Avoid duplicate notifications (this could be improved with a notified_at flag in DB)
      // For this demo, we'll just insert and let the DB handles uniques if needed, 
      // or check if a deadline_warning already exists for this task today.
      
      const { data: existing } = await supabase
        .from('notifications')
        .select('id')
        .eq('user_id', task.assigned_to)
        .eq('related_task_id', task.id)
        .eq('type', 'deadline_warning')
        .limit(1);

      if (!existing || existing.length === 0) {
        notifications.push({
          user_id: task.assigned_to,
          related_task_id: task.id,
          type: 'deadline_warning',
          message: `URGENT: Your task "${task.title}" is due in less than 4 hours!`,
        });
      }
    }

    // 2. Mark overdue tasks
    const { error: overdueError } = await supabase
      .from('tasks')
      .update({ status: 'overdue' })
      .lt('due_date', now.toISOString())
      .in('status', ['pending', 'in_progress', 'rejected', 'submitted']);

    if (overdueError) console.error('Overdue update error:', overdueError);

    // 3. Insert new notifications
    if (notifications.length > 0) {
      const { error: insertError } = await supabase
        .from('notifications')
        .insert(notifications);
      
      if (insertError) throw insertError;
    }

    return NextResponse.json({ 
      processed: upcomingTasks?.length || 0,
      notifications_sent: notifications.length 
    });
  } catch (error: any) {
    console.error('Cron Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
