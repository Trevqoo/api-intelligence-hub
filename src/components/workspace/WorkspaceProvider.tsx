'use client';

import React, { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import type { DemoScenarioId } from '@/lib/demo/engine';
import type { WorkspaceData } from './types';
import { useToast } from '@/components/providers/ToastProvider';

export type WorkspaceViewMode = 'simple' | 'technical';

const VIEW_MODE_KEY = 'aih_workspace_view_mode';
const viewModeListeners = new Set<() => void>();

function subscribeViewMode(cb: () => void) {
  viewModeListeners.add(cb);
  if (typeof window === 'undefined') return () => viewModeListeners.delete(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === VIEW_MODE_KEY) cb();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    viewModeListeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}

function getViewModeSnapshot(): WorkspaceViewMode {
  if (typeof window === 'undefined') return 'simple';
  const stored = window.localStorage.getItem(VIEW_MODE_KEY);
  return stored === 'technical' ? 'technical' : 'simple';
}

function getViewModeServerSnapshot(): WorkspaceViewMode {
  return 'simple';
}

function writeViewMode(next: WorkspaceViewMode) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(VIEW_MODE_KEY, next);
  }
  viewModeListeners.forEach((cb) => cb());
}

interface WorkspaceContextValue {
  mode: 'demo' | 'authenticated';
  basePath: '/demo' | '/dashboard';
  data: WorkspaceData | null;
  loading: boolean;
  error: string | null;
  range: '24h' | '7d' | '30d' | '90d';
  setRange: (next: '24h' | '7d' | '30d' | '90d') => void;
  viewMode: WorkspaceViewMode;
  setViewMode: (next: WorkspaceViewMode) => void;
  refresh: () => Promise<void>;
  switchDemoScenario: (scenario: DemoScenarioId) => Promise<void>;
  resetDemo: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({
  mode,
  children,
}: {
  mode: 'demo' | 'authenticated';
  children: React.ReactNode;
}) {
  const router = useRouter();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const { notify } = useToast();
  const [range, setRangeState] = useState<'24h' | '7d' | '30d' | '90d'>('7d');
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const viewMode = useSyncExternalStore(
    subscribeViewMode,
    getViewModeSnapshot,
    getViewModeServerSnapshot
  );

  const setViewMode = useCallback((next: WorkspaceViewMode) => {
    writeViewMode(next);
  }, []);

  const fetchState = useCallback(
    async (targetRange: '24h' | '7d' | '30d' | '90d'): Promise<WorkspaceData | null> => {
      const endpoint =
        mode === 'demo'
          ? `/api/demo/state?range=${targetRange}`
          : `/api/workspace/state?range=${targetRange}`;
      const res = await fetch(endpoint, { cache: 'no-store' });
      if (mode === 'authenticated' && res.status === 401) {
        router.replace('/auth/sign-in');
        return null;
      }
      if (mode === 'authenticated' && res.status === 400) {
        router.replace('/onboarding');
        return null;
      }
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load workspace data');
      }
      return { ...json, mode } as WorkspaceData;
    },
    [mode, router]
  );

  useEffect(() => {
    let active = true;
    fetchState(range)
      .then((result) => {
        if (!active) return;
        if (result) {
          setData(result);
          setError(null);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to reach workspace server.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchState, range]);

  const setRange = useCallback((next: '24h' | '7d' | '30d' | '90d') => {
    setLoading(true);
    setRangeState(next);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchState(range);
      if (result) setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to refresh workspace.');
    } finally {
      setLoading(false);
    }
  }, [fetchState, range]);

  const switchDemoScenario = useCallback(
    async (scenario: DemoScenarioId) => {
      if (mode !== 'demo') return;
      setLoading(true);
      try {
        const res = await fetch('/api/demo/scenario', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scenario }),
        });
        const json = await res.json();
        if (res.ok) {
          setData({ ...json, mode: 'demo' });
        }
      } finally {
        setLoading(false);
      }
    },
    [mode]
  );

  const resetDemo = useCallback(async () => {
    if (mode !== 'demo') return;
    setLoading(true);
    try {
      const res = await fetch('/api/demo/reset', { method: 'POST' });
      const json = await res.json();
      if (res.ok) {
        setData({ ...json, mode: 'demo' });
        notify({
          title: isFr ? 'Démo réinitialisée' : 'Demo reset',
          description: isFr
            ? 'Le bac à sable a été restauré à son état initial.'
            : 'Sandbox restored to clean initial state.',
          variant: 'info',
        });
      }
    } finally {
      setLoading(false);
    }
  }, [mode, notify, isFr]);

  return (
    <WorkspaceContext.Provider
      value={{
        mode,
        basePath: mode === 'demo' ? '/demo' : '/dashboard',
        data,
        loading,
        error,
        range,
        setRange,
        viewMode,
        setViewMode,
        refresh,
        switchDemoScenario,
        resetDemo,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
