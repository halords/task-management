import { LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/components/ui';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  description?: string;
  trend?: {
    value: number;
    isUp: boolean;
  };
  className?: string;
  iconClassName?: string;
}

export function StatsCard({ 
  title, 
  value, 
  icon: Icon, 
  description, 
  trend, 
  className,
  iconClassName 
}: StatsCardProps) {
  return (
    <Card className={cn("p-6 hover:shadow-md transition-shadow", className)}>
      <div className="flex items-center justify-between space-x-4">
        <div className="space-y-1">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 capitalize">
            {title}
          </p>
          <div className="flex items-baseline space-x-2">
            <h4 className="text-2xl font-bold text-slate-900 dark:text-white">
              {value}
            </h4>
            {trend && (
              <span className={cn(
                "text-xs font-semibold",
                trend.isUp ? "text-emerald-600" : "text-red-600"
              )}>
                {trend.isUp ? '+' : ''}{trend.value}%
              </span>
            )}
          </div>
          {description && (
            <p className="text-xs text-slate-400 dark:text-slate-500">
              {description}
            </p>
          )}
        </div>
        <div className={cn(
          "flex h-12 w-12 items-center justify-center rounded-xl",
          iconClassName || "bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20 dark:text-indigo-400"
        )}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </Card>
  );
}
