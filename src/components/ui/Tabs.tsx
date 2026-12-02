'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

export function Tabs({
  items,
  activeId,
  onChange,
  className,
}: {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        'flex items-center gap-1 overflow-x-auto border-b border-slate-200 dark:border-[#1D315C]',
        className
      )}
    >
      {items.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative inline-flex items-center gap-2 whitespace-nowrap px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer',
              active
                ? 'text-[#155DFC] dark:text-[#16D5F3]'
                : 'text-slate-600 hover:text-[#081A44] dark:text-slate-400 dark:hover:text-white'
            )}
          >
            {tab.label}
            {typeof tab.count === 'number' ? (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
                  active
                    ? 'bg-blue-100 text-[#155DFC] dark:bg-cyan-950 dark:text-[#16D5F3]'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                )}
              >
                {tab.count}
              </span>
            ) : null}
            {active ? (
              <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#155DFC] dark:bg-[#16D5F3]" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
