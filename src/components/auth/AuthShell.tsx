import React from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { LanguageToggle, ThemeToggle } from '@/components/ui/Controls';

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface-bg)]">
      <header className="flex items-center justify-between px-6 py-4">
        <Link href="/">
          <BrandLogo size="sm" />
        </Link>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-lg shadow-blue-950/5 dark:border-[#1D315C] dark:bg-[#0B1733]">
          <div className="mb-6 text-center">
            <h1 className="text-xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">{title}</h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{subtitle}</p>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
