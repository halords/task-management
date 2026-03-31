import { format, formatDistanceToNow, isPast } from 'date-fns';

export function formatDate(date: string | Date | null | undefined) {
  if (!date) return 'No date';
  const d = new Date(date);
  if (isNaN(d.getTime())) return 'Invalid date';
  return format(d, 'MMM d, yyyy h:mm a');
}

export function formatRelativeTime(date: string | Date | null | undefined) {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  if (isPast(d)) {
    return `${formatDistanceToNow(d)} ago`;
  }
  return `in ${formatDistanceToNow(d)}`;
}

export function isOverdue(date: string | Date | null | undefined) {
  if (!date) return false;
  const d = new Date(date);
  if (isNaN(d.getTime())) return false;
  return isPast(d);
}

export function getCountdown(date: string | Date | null | undefined) {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  if (isPast(d)) return 'Expired';
  
  const diff = d.getTime() - new Date().getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
