import { createClient } from '@/lib/supabase/client';

export async function uploadMOV(file: File, userId: string, taskId: string) {
  const supabase = createClient();
  const fileExt = file.name.split('.').pop();
  const fileName = `${Math.random()}.${fileExt}`;
  const filePath = `${userId}/${taskId}/${fileName}`;

  const { data, error } = await supabase.storage
    .from('task-submissions')
    .upload(filePath, file);

  if (error) {
    throw error;
  }

  const { data: { publicUrl } } = supabase.storage
    .from('task-submissions')
    .getPublicUrl(filePath);

  return publicUrl;
}
