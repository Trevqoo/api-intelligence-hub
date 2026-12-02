import React from 'react';
import { cn } from '@/lib/utils';

export type BadgeTone = 'neutral' | 'blue' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'purple';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700',
  blue: 'bg-blue-50 text-[#155DFC] border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70',
  cyan: 'bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-950/60 dark:text-[#16D5F3] dark:border-cyan-800/70',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
  amber: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  rose: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
  purple: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70',
};

const DOT_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-slate-400',
  blue: 'bg-[#155DFC]',
  cyan: 'bg-[#16D5F3]',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  purple: 'bg-indigo-500',
};

export function Badge({
  tone = 'neutral',
  dot = false,
  className,
  children,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE_CLASSES[tone],
        className
      )}
    >
      {dot ? <span className={cn('h-1.5 w-1.5 rounded-full', DOT_CLASSES[tone])} /> : null}
      {children}
    </span>
  );
}

export function severityTone(severity: string): BadgeTone {
  switch (severity) {
    case 'critical':
      return 'rose';
    case 'high':
      return 'amber';
    case 'medium':
      return 'blue';
    case 'low':
      return 'cyan';
    default:
      return 'neutral';
  }
}

export function sellerStatusTone(status: string): BadgeTone {
  switch (status) {
    case 'active':
      return 'emerald';
    case 'approaching_quota':
      return 'amber';
    case 'anomaly_detected':
    case 'suspended':
      return 'rose';
    case 'credentials_issued':
      return 'blue';
    case 'unknown_activity':
      return 'purple';
    default:
      return 'neutral';
  }
}
