'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  LayoutDashboard,
  Store,
  HeartPulse,
  BellRing,
  ListFilter,
  UploadCloud,
  SlidersHorizontal,
  BarChart3,
  Sparkles,
  FileText,
  Settings,
  HelpCircle,
  UserCog,
  LogOut,
  Menu,
  X,
  RotateCcw,
  FlaskConical,
  Bell,
  Search,
} from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { LanguageToggle, ThemeToggle } from '@/components/ui/Controls';
import { DEMO_SCENARIOS, type DemoScenarioId } from '@/lib/demo/engine';
import { useWorkspace } from './WorkspaceProvider';
import { CommandPalette } from './CommandPalette';
import { cn } from '@/lib/utils';

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { mode, basePath, data, switchDemoScenario, resetDemo, refresh } = useWorkspace();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const tSide = useTranslations('dashboard.sidebar');
  const tDemo = useTranslations('dashboard.demo');
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navItems = [
    { href: basePath, label: tSide('overview'), icon: LayoutDashboard, exact: true },
    { href: `${basePath}/sellers`, label: tSide('sellers'), icon: Store },
    { href: `${basePath}/health`, label: tSide('health'), icon: HeartPulse },
    {
      href: `${basePath}/alerts`,
      label: tSide('alerts'),
      icon: BellRing,
      badge: data?.analytics.kpis.openAlerts || 0,
    },
    { href: `${basePath}/events`, label: tSide('events'), icon: ListFilter },
    ...(mode === 'authenticated'
      ? [{ href: `${basePath}/ingestion`, label: tSide('ingestion'), icon: UploadCloud }]
      : []),
    { href: `${basePath}/policies`, label: tSide('policies'), icon: SlidersHorizontal },
    { href: `${basePath}/analytics`, label: tSide('analytics'), icon: BarChart3 },
    { href: `${basePath}/ai`, label: tSide('aiAssistant'), icon: Sparkles },
    { href: `${basePath}/reports`, label: tSide('reports'), icon: FileText },
    ...(mode === 'authenticated'
      ? [
          { href: `${basePath}/settings`, label: tSide('settings'), icon: Settings },
          { href: `${basePath}/profile`, label: tSide('profile'), icon: UserCog },
        ]
      : []),
    { href: `${basePath}/help`, label: tSide('help'), icon: HelpCircle },
  ];

  const handleSignOut = async () => {
    await fetch('/api/auth/sign-out', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  const handleOrgSwitch = async (orgId: string) => {
    await fetch('/api/organizations/switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ organizationId: orgId }),
    });
    await refresh();
  };

  const unreadCount = (data?.notifications || []).filter((n) => !n.isRead).length;

  const markNotificationsRead = async () => {
    setNotifOpen((prev) => !prev);
    if (mode === 'authenticated' && unreadCount > 0) {
      await fetch('/api/workspace/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark_notifications_read' }),
      });
      await refresh();
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between gap-2 border-b border-slate-200 px-4 dark:border-[#1D315C]">
        <Link href="/" className="inline-flex min-w-0">
          <BrandLogo variant="compact" size="sm" />
        </Link>
        <div className="flex items-center gap-1.5">
          <Badge tone={mode === 'demo' ? 'cyan' : 'blue'}>
            {mode === 'demo' ? 'DEMO' : data?.currentRole?.split('_')[0] || 'ORG'}
          </Badge>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label={isFr ? 'Fermer le menu latéral' : 'Close sidebar'}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-[#102044] lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {mode === 'authenticated' && data?.memberships && data.memberships.length > 0 ? (
        <div className="border-b border-slate-200 p-3 dark:border-[#1D315C]">
          <select
            aria-label="Active Organization"
            value={data.organization?.id || ''}
            onChange={(e) => handleOrgSwitch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-[#081A44] dark:border-[#1D315C] dark:bg-[#08142E] dark:text-white"
          >
            {data.memberships.map((m) => (
              <option key={m.organizationId} value={m.organizationId}>
                {m.organizationName}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Workspace navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileNavOpen(false)}
              className={cn(
                'flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-[#155DFC] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#081A44] dark:text-slate-300 dark:hover:bg-[#102044] dark:hover:text-white'
              )}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 ? (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                    active ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                  )}
                >
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-3 dark:border-[#1D315C]">
        {mode === 'demo' ? (
          <Link href="/auth/sign-up" className="block">
            <Button variant="primary" size="sm" className="w-full">
              {tDemo('createRealAccount')}
            </Button>
          </Link>
        ) : (
          <div className="space-y-2">
            <div className="truncate px-2 text-xs">
              <p className="truncate font-semibold text-[#081A44] dark:text-white">{data?.currentUser?.name}</p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{data?.currentUser?.email}</p>
            </div>
            <Button variant="ghost" size="sm" className="w-full justify-start" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              {tSide('signOut')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--surface-bg)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white dark:border-[#1D315C] dark:bg-[#0B1733] lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#081A44]/50 backdrop-blur-xs" onClick={() => setMobileNavOpen(false)} />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl dark:bg-[#0B1733]">
            {sidebarContent}
          </div>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md dark:border-[#1D315C] dark:bg-[#0B1733]/95 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={isFr ? 'Ouvrir la navigation' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 dark:border-[#1D315C] dark:text-slate-300 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="truncate">
              <p className="truncate text-sm font-semibold text-[#081A44] dark:text-white">
                {mode === 'demo'
                  ? isFr
                    ? 'Horizon Expériences'
                    : 'Horizon Experiences Platform'
                  : data?.organization?.name || (isFr ? 'Espace de travail' : 'Workspace')}
              </p>
              <p className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                {mode === 'demo'
                  ? isFr
                    ? 'Plateforme de réservation · Données fictives isolées'
                    : 'Booking & Experiences Platform · Isolated Demo Data'
                  : isFr
                    ? 'Espace client isolé PostgreSQL'
                    : 'Isolated PostgreSQL Tenant Workspace'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label={isFr ? 'Ouvrir la recherche rapide (Ctrl+K)' : 'Open quick search (Ctrl+K)'}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-500 transition-colors hover:border-[#155DFC] hover:text-[#081A44] dark:border-[#1D315C] dark:bg-[#08142E] dark:text-slate-300 dark:hover:border-[#16D5F3] dark:hover:text-white cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{isFr ? 'Rechercher…' : 'Search…'}</span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1 py-0.5 font-mono text-[10px] text-slate-400 dark:border-[#1D315C] dark:bg-[#0B1733] sm:inline">
                Ctrl K
              </kbd>
            </button>
            {mode === 'authenticated' ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={markNotificationsRead}
                  aria-label="Notifications"
                  className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-[#1D315C] dark:bg-[#0B1733] dark:text-slate-300 cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 ? (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  ) : null}
                </button>
                {notifOpen ? (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-[#1D315C] dark:bg-[#0B1733]">
                    <p className="text-xs font-semibold text-[#081A44] dark:text-white">
                      {isFr ? 'Notifications intégrées' : 'In-App Notifications'}
                    </p>
                    <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                      {(data?.notifications || []).length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-500">
                          {isFr ? 'Aucune notification pour le moment.' : 'No notifications yet.'}
                        </p>
                      ) : (
                        (data?.notifications || []).slice(0, 6).map((n) => (
                          <div key={n.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs dark:border-[#1D315C] dark:bg-[#08142E]">
                            <p className="font-semibold text-[#081A44] dark:text-white">{n.title}</p>
                            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">{n.body}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </header>

        {/* Compact Demo Sandbox Banner & 7-Scenario Selector */}
        {mode === 'demo' ? (
          <div className="border-b border-blue-200/80 bg-gradient-to-r from-[#081A44] via-[#0E2868] to-[#081A44] px-4 py-2 text-white sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <FlaskConical className="h-4 w-4 shrink-0 text-[#16D5F3]" />
                <p className="truncate text-xs font-semibold text-[#16D5F3]">
                  {tDemo('bannerTitle')}
                  <span className="ml-2 hidden font-normal text-slate-200 xl:inline">
                    — {tDemo('bannerSubtitle')}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="demo-scenario-select">
                  {tDemo('scenarioLabel')}
                </label>
                <select
                  id="demo-scenario-select"
                  value={data?.scenario || 'seller_investigation'}
                  onChange={(e) => switchDemoScenario(e.target.value as DemoScenarioId)}
                  className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-medium text-white focus:border-[#16D5F3] focus:outline-none cursor-pointer"
                >
                  {DEMO_SCENARIOS.map((sc) => (
                    <option key={sc} value={sc} className="bg-[#081A44] text-white">
                      {tDemo(`scenarios.${sc}.label`)}
                    </option>
                  ))}
                </select>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={resetDemo}
                  className="border-white/25 bg-white/10 text-white hover:bg-white/20 dark:border-white/25 dark:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {tDemo('resetDemo')}
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
