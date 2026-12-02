'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  Search,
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
  FlaskConical,
  CornerDownLeft,
  X,
} from 'lucide-react';
import { useWorkspace } from './WorkspaceProvider';
import { DEMO_SCENARIOS, type DemoScenarioId } from '@/lib/demo/engine';
import {
  formatNum,
  localizeBusinessCategory,
  localizeScenario,
  localizeSeverity,
} from '@/lib/i18n-helpers';
import { cn } from '@/lib/utils';

interface CommandItem {
  id: string;
  group: 'nav' | 'seller' | 'alert' | 'scenario';
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { mode, basePath, data, switchDemoScenario } = useWorkspace();
  const router = useRouter();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const tSide = useTranslations('dashboard.sidebar');

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const go = (href: string) => {
      onClose();
      setQuery('');
      router.push(href);
    };

    const navItems: CommandItem[] = [
      { id: 'nav-overview', group: 'nav', title: tSide('overview'), subtitle: basePath, icon: LayoutDashboard, onSelect: () => go(basePath) },
      { id: 'nav-sellers', group: 'nav', title: tSide('sellers'), subtitle: `${basePath}/sellers`, icon: Store, onSelect: () => go(`${basePath}/sellers`) },
      { id: 'nav-health', group: 'nav', title: tSide('health'), subtitle: `${basePath}/health`, icon: HeartPulse, onSelect: () => go(`${basePath}/health`) },
      { id: 'nav-alerts', group: 'nav', title: tSide('alerts'), subtitle: `${basePath}/alerts`, icon: BellRing, onSelect: () => go(`${basePath}/alerts`) },
      { id: 'nav-events', group: 'nav', title: tSide('events'), subtitle: `${basePath}/events`, icon: ListFilter, onSelect: () => go(`${basePath}/events`) },
      ...(mode === 'authenticated'
        ? [{ id: 'nav-ingestion', group: 'nav' as const, title: tSide('ingestion'), subtitle: `${basePath}/ingestion`, icon: UploadCloud, onSelect: () => go(`${basePath}/ingestion`) }]
        : []),
      { id: 'nav-policies', group: 'nav', title: tSide('policies'), subtitle: `${basePath}/policies`, icon: SlidersHorizontal, onSelect: () => go(`${basePath}/policies`) },
      { id: 'nav-analytics', group: 'nav', title: tSide('analytics'), subtitle: `${basePath}/analytics`, icon: BarChart3, onSelect: () => go(`${basePath}/analytics`) },
      { id: 'nav-ai', group: 'nav', title: tSide('aiAssistant'), subtitle: `${basePath}/ai`, icon: Sparkles, onSelect: () => go(`${basePath}/ai`) },
      { id: 'nav-reports', group: 'nav', title: tSide('reports'), subtitle: `${basePath}/reports`, icon: FileText, onSelect: () => go(`${basePath}/reports`) },
      ...(mode === 'authenticated'
        ? [{ id: 'nav-settings', group: 'nav' as const, title: tSide('settings'), subtitle: `${basePath}/settings`, icon: Settings, onSelect: () => go(`${basePath}/settings`) }]
        : []),
      { id: 'nav-help', group: 'nav', title: tSide('help'), subtitle: `${basePath}/help`, icon: HelpCircle, onSelect: () => go(`${basePath}/help`) },
    ];

    const sellerItems: CommandItem[] = (data?.sellers || []).map((s) => ({
      id: `seller-${s.id}`,
      group: 'seller',
      title: s.name,
      subtitle: `${s.externalSellerId} · ${localizeBusinessCategory(s.businessCategory, locale)} · ${formatNum(s.requests, locale)} req`,
      icon: Store,
      onSelect: () => go(`${basePath}/sellers/${encodeURIComponent(s.id)}`),
    }));

    const alertItems: CommandItem[] = (data?.alerts || [])
      .filter((a) => a.status !== 'resolved' && a.status !== 'false_positive')
      .map((a) => ({
        id: `alert-${a.id}`,
        group: 'alert',
        title: isFr ? a.titleFr : a.titleEn,
        subtitle: `${localizeSeverity(a.severity, locale)} · ${a.sellerName}`,
        icon: BellRing,
        onSelect: () => go(`${basePath}/alerts?selected=${encodeURIComponent(a.id)}`),
      }));

    const scenarioItems: CommandItem[] =
      mode === 'demo'
        ? DEMO_SCENARIOS.map((sc: DemoScenarioId) => ({
            id: `scenario-${sc}`,
            group: 'scenario',
            title: localizeScenario(sc, locale),
            subtitle: isFr ? 'Basculer le scénario de démonstration' : 'Switch interactive demo scenario',
            icon: FlaskConical,
            onSelect: () => {
              onClose();
              setQuery('');
              void switchDemoScenario(sc);
            },
          }))
        : [];

    const all = [...navItems, ...sellerItems, ...alertItems, ...scenarioItems];
    if (!query.trim()) {
      return [...navItems.slice(0, 6), ...sellerItems.slice(0, 5), ...alertItems.slice(0, 3), ...scenarioItems.slice(0, 3)];
    }

    const q = query.toLowerCase().trim();
    return all
      .filter((it) => `${it.title} ${it.subtitle}`.toLowerCase().includes(q))
      .slice(0, 14);
  }, [basePath, data?.alerts, data?.sellers, isFr, locale, mode, onClose, query, router, switchDemoScenario, tSide]);

  const safeIndex = Math.min(selectedIndex, Math.max(0, items.length - 1));

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[safeIndex]) {
        e.preventDefault();
        items[safeIndex].onSelect();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, items, safeIndex]);

  if (!open) return null;

  const groupLabels: Record<CommandItem['group'], string> = {
    nav: isFr ? 'Navigation' : 'Navigation',
    alert: isFr ? 'Alertes ouvertes' : 'Open Alerts',
    seller: isFr ? 'Vendeurs' : 'Sellers',
    scenario: isFr ? 'Scénarios démo' : 'Demo Scenarios',
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-start justify-center px-4 pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label={isFr ? 'Recherche rapide' : 'Quick Command Search'}
    >
      <div className="fixed inset-0 bg-[#081A44]/55 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-[#1D315C] dark:bg-[#0B1733]">
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3 dark:border-[#1D315C]">
          <Search className="h-4 w-4 shrink-0 text-[#155DFC] dark:text-[#16D5F3]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder={
              isFr
                ? 'Rechercher une page, un vendeur, une alerte ou un scénario…'
                : 'Jump to a page, seller, open alert, or demo scenario…'
            }
            className="w-full bg-transparent text-sm text-[#081A44] placeholder:text-slate-400 focus:outline-none dark:text-white"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Fermer la recherche rapide' : 'Close quick search'}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#102044] dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              {isFr ? 'Aucun résultat correspondant.' : 'No matching items found.'}
            </p>
          ) : (
            <ul className="space-y-0.5">
              {items.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === safeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={item.onSelect}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer',
                        active
                          ? 'bg-blue-50 text-[#081A44] dark:bg-[#102044] dark:text-white'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-[#102044]/60'
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={cn(
                            'h-4 w-4 shrink-0',
                            active ? 'text-[#155DFC] dark:text-[#16D5F3]' : 'text-slate-400'
                          )}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">{item.title}</p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{item.subtitle}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-[#08142E] dark:text-slate-400">
                          {groupLabels[item.group]}
                        </span>
                        {active ? <CornerDownLeft className="h-3.5 w-3.5 text-[#155DFC] dark:text-[#16D5F3]" /> : null}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-500 dark:border-[#1D315C] dark:bg-[#08142E] dark:text-slate-400">
          <span>{isFr ? '↑↓ naviguer · Entrée ouvrir · Échap fermer' : '↑↓ navigate · Enter open · Esc close'}</span>
          <span className="font-mono">Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
