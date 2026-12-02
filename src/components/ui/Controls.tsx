'use client';

import React, { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Globe, Moon, Sun, ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';
import { Button } from './Button';
import { cn } from '@/lib/utils';

export function LanguageToggle({ className }: { className?: string }) {
  const locale = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const switchLocale = async (next: 'en' | 'fr') => {
    if (next === locale) return;
    await fetch('/api/locale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locale: next }),
    });
    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-[#1D315C] dark:bg-[#0B1733]',
        className
      )}
      role="group"
      aria-label="Language switcher"
    >
      <Globe className="ml-2 mr-1 h-3.5 w-3.5 text-slate-400" />
      <button
        type="button"
        disabled={isPending}
        onClick={() => switchLocale('en')}
        className={cn(
          'rounded-md px-2 py-1 font-medium transition-colors cursor-pointer',
          locale === 'en'
            ? 'bg-[#155DFC] text-white'
            : 'text-slate-600 hover:text-[#081A44] dark:text-slate-300 dark:hover:text-white'
        )}
      >
        EN
      </button>
      <button
        type="button"
        disabled={isPending}
        onClick={() => switchLocale('fr')}
        className={cn(
          'rounded-md px-2 py-1 font-medium transition-colors cursor-pointer',
          locale === 'fr'
            ? 'bg-[#155DFC] text-white'
            : 'text-slate-600 hover:text-[#081A44] dark:text-slate-300 dark:hover:text-white'
        )}
      >
        FR
      </button>
    </div>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const t = useTranslations('common.theme');

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={t('toggle')}
      title={t('toggle')}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-[#081A44] cursor-pointer',
        'dark:border-[#1D315C] dark:bg-[#0B1733] dark:text-slate-300 dark:hover:bg-[#102044] dark:hover:text-white',
        className
      )}
    >
      {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

export function DateRangeSelector({
  value,
  onChange,
}: {
  value: '24h' | '7d' | '30d' | '90d';
  onChange: (value: '24h' | '7d' | '30d' | '90d') => void;
}) {
  const t = useTranslations('common.dateRange');
  const options: Array<'24h' | '7d' | '30d' | '90d'> = ['24h', '7d', '30d', '90d'];

  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-[#1D315C] dark:bg-[#0B1733]">
      <Calendar className="ml-1.5 mr-1 h-3.5 w-3.5 text-slate-400" />
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={cn(
            'rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
            value === opt
              ? 'bg-[#155DFC] text-white'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#102044]'
          )}
        >
          {t(opt)}
        </button>
      ))}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}) {
  const t = useTranslations('common.pagination');
  const from = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalItems);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-xs text-slate-500 dark:text-slate-400">
      <span>{t('showing', { from, to, total: totalItems })}</span>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="xs"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          {t('previous')}
        </Button>
        <span className="px-2 font-medium text-[#081A44] dark:text-slate-200">
          {t('pageOf', { page, pages: Math.max(1, totalPages) })}
        </span>
        <Button
          variant="outline"
          size="xs"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          {t('next')}
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
