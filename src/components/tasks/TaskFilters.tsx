'use client';

import { Input } from '@/components/ui';
import { Search, Filter, Plus } from 'lucide-react';
import { Button } from '@/components/ui';
import { TaskStatus, TaskPriority } from '@/types';
import Link from 'next/link';

interface TaskFiltersProps {
  status: string;
  setStatus: (status: string) => void;
  priority: string;
  setPriority: (priority: string) => void;
  search: string;
  setSearch: (search: string) => void;
  isAdmin?: boolean;
}

export function TaskFilters({ 
  status, 
  setStatus, 
  priority, 
  setPriority, 
  search, 
  setSearch,
  isAdmin 
}: TaskFiltersProps) {
  const statuses = [
    { label: 'All', value: 'all' },
    { label: 'Pending', value: 'pending' },
    { label: 'In Progress', value: 'in_progress' },
    { label: 'Submitted', value: 'submitted' },
    { label: 'Approved', value: 'approved' },
    { label: 'Rejected', value: 'rejected' },
    { label: 'Overdue', value: 'overdue' },
  ];

  const priorities = [
    { label: 'All Priorities', value: 'all' },
    { label: 'High', value: 'high' },
    { label: 'Medium', value: 'medium' },
    { label: 'Low', value: 'low' },
  ];

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
      <div className="flex flex-1 items-center gap-3 max-w-sm">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search tasks..."
            className="pl-10 h-10 bg-white"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex bg-slate-100 dark:bg-slate-900 rounded-lg p-1">
          {statuses.slice(0, 3).map((s) => (
            <button
              key={s.value}
              onClick={() => setStatus(s.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                status === s.value 
                  ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-800' 
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
            >
              {s.label}
            </button>
          ))}
          <select 
            className="bg-transparent text-xs font-medium text-slate-500 outline-none px-2 cursor-pointer"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all" disabled hidden>Status</option>
            {statuses.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>

        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="h-10 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 outline-none hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400"
        >
          {priorities.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>

        {isAdmin && (
          <Link href="/tasks/new">
            <Button size="sm" className="h-10">
              <Plus className="mr-2 h-4 w-4" /> New Task
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
}
