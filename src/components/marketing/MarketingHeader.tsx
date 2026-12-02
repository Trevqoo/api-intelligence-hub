'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Menu, X, Play, ArrowRight } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Button } from '@/components/ui/Button';
import { LanguageToggle, ThemeToggle } from '@/components/ui/Controls';
import { cn } from '@/lib/utils';

const PRIMARY_NAV_ITEMS = [
  { href: '/product', key: 'product' },
  { href: '/features', key: 'features' },
  { href: '/solutions', key: 'solutions' },
  { href: '/security', key: 'security' },
  { href: '/docs', key: 'documentation' },
] as const;

const MOBILE_NAV_ITEMS = [
  { href: '/product', key: 'product' },
  { href: '/features', key: 'features' },
  { href: '/solutions', key: 'solutions' },
  { href: '/how-it-works', key: 'howItWorks' },
  { href: '/security', key: 'security' },
  { href: '/docs', key: 'documentation' },
  { href: '/contact', key: 'contact' },
] as const;

export function MarketingHeader() {
  const t = useTranslations('common.nav');
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-[#F8FAFF]/90 backdrop-blur-md dark:border-[#1D315C]/80 dark:bg-[#050E24]/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0" aria-label="API Intelligence Hub Home">
          <BrandLogo size="sm" />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap',
                  active
                    ? 'bg-blue-50 text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#081A44] dark:text-slate-300 dark:hover:bg-[#102044] dark:hover:text-white'
                )}
              >
                {t(item.key)}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <LanguageToggle />
          <ThemeToggle />
          <Link href="/auth/sign-in">
            <Button variant="ghost" size="sm">
              {t('signIn')}
            </Button>
          </Link>
          <Link href="/demo">
            <Button variant="outline" size="sm">
              <Play className="h-3.5 w-3.5 text-[#155DFC] dark:text-[#16D5F3]" />
              {t('tryLiveDemo')}
            </Button>
          </Link>
          <Link href="/auth/sign-up">
            <Button variant="primary" size="sm">
              {t('getStarted')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <LanguageToggle />
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 dark:border-[#1D315C] dark:bg-[#0B1733] dark:text-slate-200"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg dark:border-[#1D315C] dark:bg-[#0B1733] lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#102044]"
            >
              {t('home')}
            </Link>
            {MOBILE_NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#102044]"
              >
                {t(item.key)}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-slate-200 pt-4 dark:border-[#1D315C]">
            <Link href="/demo" onClick={() => setMobileOpen(false)}>
              <Button variant="outline" className="w-full">
                <Play className="h-4 w-4 text-[#155DFC]" />
                {t('tryLiveDemo')}
              </Button>
            </Link>
            <div className="grid grid-cols-2 gap-2">
              <Link href="/auth/sign-in" onClick={() => setMobileOpen(false)}>
                <Button variant="ghost" className="w-full border border-slate-200 dark:border-[#1D315C]">
                  {t('signIn')}
                </Button>
              </Link>
              <Link href="/auth/sign-up" onClick={() => setMobileOpen(false)}>
                <Button variant="primary" className="w-full">
                  {t('getStarted')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
