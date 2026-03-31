import "@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "@supabase/supabase-js";

declare const Deno: any;

Deno.serve(async (req: Request) => {
  // Read service role key to bypass RLS
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const now = new Date();
    const fourHoursFromNow = new Date(now.getTime() + 4 * 60 * 60 * 1000);

    // 1. Send Deadline Warnings
    // Find tasks due within the next 4 hours
    const { data: upcomingTasks, error: fetchError } = await supabase
      .from('tasks')
      .select('*')
      .in('status', ['pending', 'in_progress', 'rejected'])
      .gt('due_date', now.toISOString())
      .lt('due_date', fourHoursFromNow.toISOString());

    if (fetchError) throw fetchError;

    const notifications = [];
    for (const task of upcomingTasks || []) {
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

    // 2. Mark Overdue Tasks
    // Tasks that have passed their due date and aren't completed/submitted
    const { error: overdueError } = await supabase
      .from('tasks')
      .update({ status: 'overdue' })
      .lt('due_date', now.toISOString())
      .in('status', ['pending', 'in_progress', 'rejected']);

    if (overdueError) console.error('Overdue update error:', overdueError);

    // 3. Auto-Approve Tasks
    // E.g., Approve tasks that have been in 'submitted' state for > 3 days
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    
    // First, find these old submissions
    const { data: oldSubmissions } = await supabase
      .from('submissions')
      .select('id, task_id')
      .eq('status', 'pending')
      .lt('submitted_at', threeDaysAgo.toISOString());

    if (oldSubmissions && oldSubmissions.length > 0) {
      const taskIds = oldSubmissions.map(s => s.task_id);
      
      // Update the submissions to approved
      await supabase
        .from('submissions')
        .update({ status: 'approved' })
        .in('id', oldSubmissions.map(s => s.id));
        
      // Update the tasks to approved
      await supabase
        .from('tasks')
        .update({ status: 'approved' })
        .in('id', taskIds);
        
      console.log(`Auto-approved ${oldSubmissions.length} submissions.`);
    }

    // 4. Analytics Generation
    // Note: Activity/Task views are strictly standard views (not Materialized). 
    // They dynamically recalculate upon querying, so we just log a successful cron run.
    console.log("Analytics: Generated periodic cron check-in successfully. All dynamically calculated views are up to date.");

    // 5. Insert new notifications
    if (notifications.length > 0) {
      const { error: insertError } = await supabase
        .from('notifications')
        .insert(notifications);
      
      if (insertError) throw insertError;
    }

    return new Response(JSON.stringify({
      message: "Cron executed successfully",
      processedTasks: upcomingTasks?.length || 0,
      notificationsSent: notifications.length,
      autoApprovedTasks: oldSubmissions?.length || 0
    }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error: any) {
    console.error("Cron function error:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { "Content-Type": "application/json" },
      status: 500,
    });
  }
});
