'use client';

import { useState } from 'react';
import { Button, Input, Textarea } from '@/components/ui';
import { Card } from '@/components/ui/Card';
import { uploadMOV } from '@/lib/utils/uploadMOV';
import { createClient } from '@/lib/supabase/client';
import { CheckCircle, Upload, Link as LinkIcon, AlertCircle } from 'lucide-react';
import { Task } from '@/types';
import { useRouter } from 'next/navigation';

interface SubmitMOVFormProps {
  task: Task;
  userId: string;
  onSuccess: () => void;
}

export function SubmitMOVForm({ task, userId, onSuccess }: SubmitMOVFormProps) {
  const [movUrl, setMovUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      let finalUrl = movUrl;

      if (task.mode_of_verification === 'image' && file) {
        finalUrl = await uploadMOV(file, userId, task.id);
      }

      if (!finalUrl) {
        throw new Error('Proof is required');
      }

      // 1. Create submission
      const { error: subError } = await supabase.from('submissions').insert({
        task_id: task.id,
        user_id: userId,
        mov_url: finalUrl,
        status: 'pending',
      });

      if (subError) throw subError;

      // 2. Update task status
      const { error: taskError } = await supabase
        .from('tasks')
        .update({ status: 'submitted' })
        .eq('id', task.id);

      if (taskError) throw taskError;

      // 3. Log activity
      await supabase.from('activity_log').insert({
        task_id: task.id,
        actor_id: userId,
        action: 'task_submitted',
        metadata: { mov_url: finalUrl },
      });

      onSuccess();
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Submission failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="p-6 border-indigo-100 dark:border-indigo-900/30 bg-indigo-50/30 dark:bg-indigo-900/10">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-10 rounded-full bg-indigo-600 flex items-center justify-center text-white">
          <Upload className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Submit Proof of Work</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-bold">
            Required: {task.mode_of_verification === 'image' ? 'Image Upload' : 'Document/Link URL'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-3 rounded-lg bg-red-50 p-4 text-sm font-medium text-red-600 dark:bg-red-900/20 dark:text-red-400">
            <AlertCircle className="h-5 w-5" />
            {error}
          </div>
        )}

        {task.mode_of_verification === 'image' ? (
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Upload Image Proof
            </label>
            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-300 border-dashed rounded-lg cursor-pointer bg-white hover:bg-slate-50 dark:bg-slate-950 dark:border-slate-800 dark:hover:bg-slate-900">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  {file ? (
                    <p className="text-sm text-indigo-600 font-semibold">{file.name}</p>
                  ) : (
                    <>
                      <Upload className="w-8 h-8 mb-3 text-slate-400" />
                      <p className="text-sm text-slate-500 dark:text-slate-400">Click to upload or drag and drop</p>
                    </>
                  )}
                </div>
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/*" 
                  onChange={(e) => setFile(e.target.files?.[0] || null)} 
                />
              </label>
            </div>
          </div>
        ) : (
          <Input
            label="Verification Link"
            placeholder="https://docs.google.com/..."
            value={movUrl}
            onChange={(e) => setMovUrl(e.target.value)}
            required
            type="url"
          />
        )}

        <Button
          type="submit"
          className="w-full h-11"
          isLoading={loading}
          disabled={loading}
        >
          <CheckCircle className="mr-2 h-5 w-5" />
          Complete Submission
        </Button>
      </form>
    </Card>
  );
}
