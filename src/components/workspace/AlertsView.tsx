'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Pencil,
  ExternalLink,
  Code2,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
} from 'lucide-react';
import { useWorkspace } from './WorkspaceProvider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, severityTone } from '@/components/ui/Badge';
import { Select, Textarea } from '@/components/ui/Input';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';
import { useToast } from '@/components/providers/ToastProvider';
import { formatDateTime } from '@/lib/utils';
import {
  formatNum,
  formatPct,
  localizeOperationCategory,
  localizeRuleCode,
} from '@/lib/i18n-helpers';

const ALERT_STATUSES = [
  'open',
  'acknowledged',
  'investigating',
  'escalated',
  'resolved',
  'false_positive',
] as const;

const EVIDENCE_KEY_LABELS: Record<string, { en: string; fr: string }> = {
  category: { en: 'Category', fr: 'Catégorie' },
  primaryCategory: { en: 'Primary Category', fr: 'Catégorie principale' },
  observed: { en: 'Observed Volume', fr: 'Volume observé' },
  observed24h: { en: 'Observed (24h)', fr: 'Observé (24 h)' },
  recent24h: { en: 'Observed (24h)', fr: 'Observé (24 h)' },
  baseline: { en: 'Normal Baseline', fr: 'Moyenne habituelle' },
  baselineDaily: { en: 'Daily Baseline', fr: 'Moyenne habituelle / jour' },
  baselinePerDay: { en: 'Daily Baseline', fr: 'Moyenne / jour' },
  ratio: { en: 'Spike Multiplier', fr: 'Facteur de hausse' },
  multiplier: { en: 'Spike Multiplier', fr: 'Facteur de hausse' },
  authFailures: { en: 'Auth Failures', fr: 'Échecs d’auth.' },
  authFailureCount: { en: 'Auth Failures', fr: 'Échecs d’auth.' },
  authFailureRatePct: { en: 'Auth Failure Rate', fr: 'Taux d’échec auth.' },
  topEndpoint: { en: 'Primary Endpoint', fr: 'Endpoint principal' },
  serverErrors: { en: 'Server Errors (5xx)', fr: 'Erreurs serveur (5xx)' },
  serverErrorCount: { en: 'Server Errors (5xx)', fr: 'Erreurs serveur (5xx)' },
  serverErrorRatePct: { en: 'Server Error Rate', fr: 'Taux d’erreur 5xx' },
  totalRequests: { en: 'Total Requests', fr: 'Requêtes totales' },
  errorRatePct: { en: 'Error Rate', fr: 'Taux d’erreur' },
  exportCalls: { en: 'Export Requests', fr: 'Appels d’export' },
  largeResponses: { en: 'Large Responses', fr: 'Réponses volumineuses' },
  totalKilobytes: { en: 'Total Payload Size', fr: 'Volume transféré' },
  totalBytes: { en: 'Exported Size', fr: 'Volume transféré' },
  p95Ms: { en: 'P95 Latency', fr: 'Latence P95' },
  p95LatencyMs: { en: 'P95 Latency', fr: 'Latence P95' },
  thresholdMs: { en: 'Latency Threshold', fr: 'Seuil de latence' },
  quotaUsagePct: { en: 'Quota Used', fr: 'Quota utilisé' },
  utilizationPct: { en: 'Quota Utilization', fr: 'Utilisation du quota' },
  dailyQuota: { en: 'Daily Quota', fr: 'Quota quotidien' },
  uniqueIps: { en: 'Distinct IPs', fr: 'Adresses IP distinctes' },
};

function formatBytes(bytes: number, locale: string): string {
  if (bytes >= 1_048_576) return `${formatNum(bytes / 1_048_576, locale, 1)} ${locale === 'fr' ? 'Mo' : 'MB'}`;
  if (bytes >= 1024) return `${formatNum(bytes / 1024, locale, 1)} ${locale === 'fr' ? 'Ko' : 'KB'}`;
  return `${formatNum(bytes, locale)} ${locale === 'fr' ? 'o' : 'B'}`;
}

function VisualEvidenceCard({
  evidence,
  ruleCode,
  basePath,
  locale,
}: {
  evidence: Record<string, unknown>;
  ruleCode: string;
  basePath: string;
  locale: string;
}) {
  const isFr = locale === 'fr';
  const [showRawJson, setShowRawJson] = useState(false);

  const observedVal =
    typeof evidence.observed24h === 'number'
      ? evidence.observed24h
      : typeof evidence.observed === 'number'
        ? evidence.observed
        : typeof evidence.recent24h === 'number'
          ? evidence.recent24h
          : typeof evidence.p95LatencyMs === 'number'
            ? evidence.p95LatencyMs
            : null;
  const baselineVal =
    typeof evidence.baselineDaily === 'number'
      ? evidence.baselineDaily
      : typeof evidence.baseline === 'number'
        ? evidence.baseline
        : typeof evidence.baselinePerDay === 'number'
          ? evidence.baselinePerDay
          : typeof evidence.dailyQuota === 'number'
            ? evidence.dailyQuota
            : typeof evidence.thresholdMs === 'number'
              ? evidence.thresholdMs
              : null;
  const ratioVal =
    typeof evidence.multiplier === 'number'
      ? evidence.multiplier
      : typeof evidence.ratio === 'number'
        ? evidence.ratio
        : null;
  const isLatencyCompare = typeof evidence.p95LatencyMs === 'number' && typeof evidence.thresholdMs === 'number';
  const isQuotaCompare = typeof evidence.observed24h === 'number' && typeof evidence.dailyQuota === 'number';
  const compareUnit = isLatencyCompare ? 'ms' : isFr ? 'req' : 'req';

  const sampleEventIds = Array.isArray(evidence.sampleEventIds)
    ? evidence.sampleEventIds.filter((x): x is string => typeof x === 'string')
    : [];

  const metricTiles: Array<{ label: string; value: string; highlight?: boolean }> = [];
  for (const [key, rawVal] of Object.entries(evidence)) {
    if (key === 'sampleEventIds' || rawVal === null || rawVal === undefined || typeof rawVal === 'object') {
      continue;
    }
    const meta = EVIDENCE_KEY_LABELS[key];
    const label = meta ? (isFr ? meta.fr : meta.en) : key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ');
    let display = String(rawVal);
    if ((key === 'category' || key === 'primaryCategory') && typeof rawVal === 'string') {
      display = localizeOperationCategory(rawVal, locale);
    } else if ((key === 'ratio' || key === 'multiplier') && typeof rawVal === 'number') {
      display = `×${formatNum(rawVal, locale, 1)}`;
    } else if (
      (key === 'errorRatePct' ||
        key === 'quotaUsagePct' ||
        key === 'utilizationPct' ||
        key === 'authFailureRatePct' ||
        key === 'serverErrorRatePct') &&
      typeof rawVal === 'number'
    ) {
      display = formatPct(rawVal, locale);
    } else if (key === 'totalBytes' && typeof rawVal === 'number') {
      display = formatBytes(rawVal, locale);
    } else if (key === 'totalKilobytes' && typeof rawVal === 'number') {
      display = formatBytes(rawVal * 1024, locale);
    } else if ((key === 'p95Ms' || key === 'p95LatencyMs' || key === 'thresholdMs') && typeof rawVal === 'number') {
      display = `${formatNum(rawVal, locale)} ms`;
    } else if (typeof rawVal === 'number') {
      display = formatNum(rawVal, locale, rawVal % 1 === 0 ? 0 : 1);
    }
    metricTiles.push({
      label,
      value: display,
      highlight:
        key === 'ratio' ||
        key === 'multiplier' ||
        key === 'observed' ||
        key === 'observed24h' ||
        key === 'recent24h' ||
        key === 'authFailures' ||
        key === 'authFailureCount' ||
        key === 'serverErrorCount' ||
        key === 'errorRatePct' ||
        key === 'authFailureRatePct' ||
        key === 'serverErrorRatePct' ||
        key === 'p95LatencyMs',
    });
  }

  const maxCompare = Math.max(observedVal || 0, baselineVal || 0, 1);

  return (
    <div className="mt-2.5 space-y-3.5">
      {/* Visual Comparison Bar when Observed vs Baseline/Threshold exists */}
      {observedVal !== null && baselineVal !== null ? (
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-[#1D315C] dark:bg-[#08142E]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#081A44] dark:text-white">
              {isFr ? 'Comparaison : Observé vs. Habitude' : 'Comparison: Observed vs. Normal Baseline'}
            </span>
            {ratioVal !== null ? (
              <Badge tone={ratioVal >= 3 ? 'rose' : 'amber'}>
                {isFr
                  ? `×${formatNum(ratioVal, 'fr', 1)} par rapport à la normale`
                  : `${formatNum(ratioVal, 'en', 1)}× normal baseline`}
              </Badge>
            ) : null}
          </div>
          <div className="mt-3 space-y-2.5">
            <div>
              <div className="flex justify-between text-[11px] font-medium">
                <span className="text-amber-700 dark:text-amber-300">
                  {isFr ? 'Activité observée' : 'Observed Activity'}
                </span>
                <span className="font-semibold text-[#081A44] dark:text-white">
                  {formatNum(observedVal, locale)} {compareUnit}
                </span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#102044]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-500"
                  style={{ width: `${Math.max(8, Math.round((observedVal / maxCompare) * 100))}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[11px] font-medium">
                <span className="text-slate-500 dark:text-slate-400">
                  {isQuotaCompare
                    ? isFr
                      ? 'Quota quotidien configuré'
                      : 'Configured Daily Quota'
                    : isLatencyCompare
                      ? isFr
                        ? 'Seuil de latence toléré'
                        : 'Latency Threshold'
                      : isFr
                        ? 'Moyenne habituelle (référence)'
                        : 'Historical Baseline'}
                </span>
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  {formatNum(baselineVal, locale, 1)} {compareUnit}
                </span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#102044]">
                <div
                  className="h-full rounded-full bg-[#155DFC] dark:bg-[#16D5F3] transition-all duration-500"
                  style={{ width: `${Math.max(5, Math.round((baselineVal / maxCompare) * 100))}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Clean Structured Proof Tiles */}
      {metricTiles.length > 0 ? (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {metricTiles.map((tile, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 dark:border-[#1D315C] dark:bg-[#0B1733]"
            >
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{tile.label}</p>
              <p
                className={`mt-0.5 text-sm font-bold ${
                  tile.highlight
                    ? 'text-[#155DFC] dark:text-[#16D5F3]'
                    : 'text-[#081A44] dark:text-white'
                }`}
              >
                {tile.value}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      {/* Clickable Supporting Event Chips -> Direct jump to Event Explorer */}
      {sampleEventIds.length > 0 ? (
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {isFr
              ? 'Échantillon d’événements justificatifs (cliquez pour inspecter dans l’explorateur) :'
              : 'Sample supporting events (click to inspect in Event Explorer):'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {sampleEventIds.slice(0, 6).map((id) => (
              <Link
                key={id}
                href={`${basePath}/events?q=${encodeURIComponent(id)}`}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1 font-mono text-[11px] font-medium text-[#155DFC] transition-colors hover:bg-blue-100 dark:border-blue-900 dark:bg-[#102044] dark:text-[#16D5F3]"
              >
                <span>{id.length > 18 ? `${id.slice(0, 16)}…` : id}</span>
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      {/* Collapsible Technical JSON Toggle for Engineers */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => setShowRawJson((v) => !v)}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 hover:text-[#155DFC] dark:text-slate-400 dark:hover:text-[#16D5F3] cursor-pointer"
        >
          <Code2 className="h-3.5 w-3.5" />
          <span>
            {showRawJson
              ? isFr
                ? 'Masquer les données JSON techniques'
                : 'Hide Technical Raw JSON'
              : isFr
                ? 'Voir les données JSON techniques'
                : 'View Technical Raw JSON'}
          </span>
          {showRawJson ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>

        {showRawJson ? (
          <div className="mt-2 space-y-1.5">
            <p className="font-mono text-[10px] text-slate-400">rule_code: {ruleCode}</p>
            <pre className="overflow-x-auto rounded-lg bg-[#081A44] p-3 font-mono text-[11px] text-cyan-200">
              {JSON.stringify(evidence, null, 2)}
            </pre>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function AlertsView() {
  const { data, loading, mode, basePath, refresh } = useWorkspace();
  const params = useSearchParams();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const t = useTranslations('modules.alerts');
  const tSev = useTranslations('common.severities');
  const tStat = useTranslations('common.alertStatuses');
  const { notify } = useToast();

  const [selectedId, setSelectedId] = useState<string | null>(params.get('selected'));
  const [sevFilter, setSevFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const filtered = useMemo(() => {
    return (data?.alerts || []).filter((a) => {
      if (sevFilter !== 'all' && a.severity !== sevFilter) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      return true;
    });
  }, [data?.alerts, sevFilter, statusFilter]);

  const activeAlert =
    filtered.find((a) => a.id === selectedId) ||
    (data?.alerts || []).find((a) => a.id === selectedId) ||
    filtered[0] ||
    null;

  if (loading && !data) return <Skeleton className="h-96 w-full" />;

  const handleStatusChange = async (alertId: string, status: string) => {
    const endpoint = mode === 'demo' ? '/api/demo/alerts' : '/api/workspace/alerts';
    const method = mode === 'demo' ? 'POST' : 'PATCH';
    const res = await fetch(endpoint, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ alertId, status }),
    });
    if (res.ok) {
      await refresh();
      notify({
        title: isFr ? "Statut d'enquête mis à jour" : 'Investigation status updated',
        description: tStat(status as Parameters<typeof tStat>[0]),
        variant: 'success',
      });
    } else {
      const err = await res.json().catch(() => ({}));
      notify({ title: err.error || (isFr ? "Impossible de mettre à jour l'alerte" : 'Unable to update alert'), variant: 'error' });
    }
  };

  const handleRunScan = async () => {
    if (mode !== 'authenticated') {
      notify({
        title: isFr ? 'Analyse active en temps réel sur la démo' : 'Demo anomalies update live with scenario selection',
        variant: 'info',
      });
      return;
    }
    setScanning(true);
    try {
      const res = await fetch('/api/workspace/alerts', { method: 'POST', body: JSON.stringify({}) });
      const json = await res.json();
      await refresh();
      notify({
        title: isFr ? 'Analyse terminée' : 'Anomaly scan completed',
        description: isFr
          ? `${formatNum(json.alertsCreated || 0, 'fr')} nouvelle(s) alerte(s) détectée(s).`
          : `${json.alertsCreated || 0} new alert(s) generated.`,
        variant: 'success',
      });
    } finally {
      setScanning(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAlert || noteContent.trim().length < 2) return;
    setSavingNote(true);
    try {
      const endpoint = mode === 'demo' ? '/api/demo/notes' : '/api/workspace/notes';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityType: 'alert',
          entityId: activeAlert.id,
          content: noteContent.trim(),
        }),
      });
      if (res.ok) {
        setNoteContent('');
        await refresh();
        notify({ title: isFr ? 'Note ajoutée' : 'Investigation note saved', variant: 'success' });
      } else {
        const err = await res.json().catch(() => ({}));
        notify({ title: err.error || (isFr ? 'Impossible d’enregistrer la note' : 'Could not save note'), variant: 'error' });
      }
    } finally {
      setSavingNote(false);
    }
  };

  const handleEditNote = async (noteId: string) => {
    if (editText.trim().length < 2) return;
    const endpoint = mode === 'demo' ? '/api/demo/notes' : '/api/workspace/notes';
    const res = await fetch(endpoint, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ noteId, content: editText.trim() }),
    });
    if (res.ok) {
      setEditingNoteId(null);
      setEditText('');
      await refresh();
      notify({ title: isFr ? 'Note modifiée' : 'Note updated', variant: 'success' });
    }
  };

  const activeNotes = activeAlert
    ? (data?.notes || []).filter((n) => n.entityType === 'alert' && n.entityId === activeAlert.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">{t('title')}</h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('subtitle')}</p>
        </div>
        <Button variant="primary" size="sm" loading={scanning} onClick={handleRunScan}>
          <RefreshCw className="h-3.5 w-3.5" />
          {t('runDetection')}
        </Button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-2 lg:w-1/2">
        <Select
          value={sevFilter}
          onChange={(e) => setSevFilter(e.target.value)}
          aria-label={isFr ? 'Filtrer par sévérité' : 'Filter by severity'}
        >
          <option value="all">{isFr ? 'Toutes les sévérités' : 'All Severities'}</option>
          {(['critical', 'high', 'medium', 'low', 'informational'] as const).map((s) => (
            <option key={s} value={s}>{tSev(s)}</option>
          ))}
        </Select>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label={isFr ? 'Filtrer par statut' : 'Filter by status'}
        >
          <option value="all">{isFr ? 'Tous les statuts' : 'All Statuses'}</option>
          {ALERT_STATUSES.map((st) => (
            <option key={st} value={st}>{tStat(st)}</option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={isFr ? 'Aucune alerte détectée' : 'No alerts match your filters'}
          description={
            isFr
              ? "Lancez une analyse d'anomalies ou changez de scénario."
              : 'Run an anomaly scan or adjust your status filters.'
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Alert Queue List */}
          <div className="space-y-2.5 lg:col-span-5">
            {filtered.map((a) => {
              const selected = activeAlert?.id === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedId(a.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-[#155DFC] bg-blue-50/70 shadow-sm dark:border-[#16D5F3] dark:bg-[#102044]'
                      : 'border-slate-200 bg-white hover:border-blue-300 dark:border-[#1D315C] dark:bg-[#0B1733]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge tone={severityTone(a.severity)} dot>{tSev(a.severity)}</Badge>
                      <Badge tone="neutral">{tStat(a.status)}</Badge>
                    </div>
                    <span className="truncate text-[11px] font-medium text-slate-400">
                      {localizeRuleCode(a.ruleCode, locale)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#081A44] dark:text-white">
                    {isFr ? a.titleFr : a.titleEn}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                    {isFr ? a.summaryFr : a.summaryEn}
                  </p>
                  <p className="mt-2 text-[11px] text-slate-400">
                    {a.sellerName} · {formatDateTime(a.createdAt, locale)}
                  </p>
                </button>
              );
            })}
          </div>

          {/* 5-Part Plain-Language Alert Detail + Visual Evidence + Investigation Workflow */}
          {activeAlert ? (
            <div className="space-y-4 lg:col-span-7">
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={severityTone(activeAlert.severity)} dot>{tSev(activeAlert.severity)}</Badge>
                        <Badge tone="blue">{tStat(activeAlert.status)}</Badge>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {localizeRuleCode(activeAlert.ruleCode, locale)}
                        </span>
                      </div>
                      <CardTitle className="mt-2 flex items-center gap-2 text-lg">
                        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500" />
                        {isFr ? activeAlert.titleFr : activeAlert.titleEn}
                      </CardTitle>
                      {activeAlert.sellerId ? (
                        <Link
                          href={`${basePath}/sellers/${encodeURIComponent(activeAlert.sellerId)}`}
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#155DFC] hover:underline dark:text-[#16D5F3]"
                        >
                          {activeAlert.sellerName}
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      ) : null}
                    </div>
                    <div className="w-48">
                      <Select
                        label={t('workflow.status')}
                        value={activeAlert.status}
                        onChange={(e) => handleStatusChange(activeAlert.id, e.target.value)}
                      >
                        {ALERT_STATUSES.map((st) => (
                          <option key={st} value={st}>{tStat(st)}</option>
                        ))}
                      </Select>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 text-sm">
                  {/* 1. What happened */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-[#1D315C] dark:bg-[#08142E]">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#155DFC] dark:text-[#16D5F3]">
                      1. {t('sections.what')}
                    </p>
                    <p className="mt-1.5 text-slate-700 dark:text-slate-200">
                      {isFr ? activeAlert.summaryFr : activeAlert.summaryEn}
                    </p>
                  </div>

                  {/* 2. Why detected */}
                  <div className="rounded-xl border border-slate-200 p-4 dark:border-[#1D315C]">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#155DFC] dark:text-[#16D5F3]">
                      2. {t('sections.why')}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {isFr ? activeAlert.detectionReasonFr : activeAlert.detectionReasonEn}
                    </p>
                  </div>

                  {/* 3. Visual Supporting Evidence Card + Collapsible Raw JSON */}
                  <div className="rounded-xl border border-slate-200 p-4 dark:border-[#1D315C]">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#155DFC] dark:text-[#16D5F3]">
                      3. {t('sections.evidence')}
                    </p>
                    <VisualEvidenceCard
                      evidence={activeAlert.evidence}
                      ruleCode={activeAlert.ruleCode}
                      basePath={basePath}
                      locale={locale}
                    />
                  </div>

                  {/* 4 & 5: Explanations + Recommendations */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 p-4 dark:border-[#1D315C]">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        4. {t('sections.explanations')}
                      </p>
                      <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-600 dark:text-slate-300">
                        {(isFr ? activeAlert.explanationsFr : activeAlert.explanationsEn).map((ex, i) => (
                          <li key={i}>{ex}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                      <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                        5. {t('sections.actions')}
                      </p>
                      <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                        {(isFr ? activeAlert.recommendationsFr : activeAlert.recommendationsEn).map((rec, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Investigation Internal Notes */}
              <Card>
                <CardHeader>
                  <CardTitle>{t('workflow.history')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <form onSubmit={handleAddNote} className="space-y-3">
                    <Textarea
                      label={t('workflow.addNote')}
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      placeholder={t('workflow.notePlaceholder')}
                    />
                    <Button type="submit" variant="primary" size="sm" loading={savingNote}>
                      {t('workflow.saveNote')}
                    </Button>
                  </form>

                  <div className="space-y-2.5">
                    {activeNotes.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        {isFr
                          ? 'Aucune note enregistrée sur cette alerte.'
                          : 'No investigation notes recorded on this alert yet.'}
                      </p>
                    ) : (
                      activeNotes.map((n) => {
                        const displayContent = isFr && n.contentFr ? n.contentFr : n.content;
                        const displayAuthor = isFr && n.authorNameFr ? n.authorNameFr : n.authorName;
                        return (
                          <div
                            key={n.id}
                            className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-[#1D315C] dark:bg-[#08142E]"
                          >
                            <div className="flex items-center justify-between text-xs text-slate-500">
                              <span className="font-semibold text-[#081A44] dark:text-white">{displayAuthor}</span>
                              <div className="flex items-center gap-2">
                                <span>
                                  {formatDateTime(n.createdAt, locale)}
                                  {n.isEdited ? (isFr ? ' (modifiée)' : ' (edited)') : ''}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingNoteId(n.id);
                                    setEditText(displayContent);
                                  }}
                                  aria-label={isFr ? 'Modifier la note' : 'Edit note'}
                                  className="rounded p-1 hover:bg-slate-200 dark:hover:bg-[#102044] cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                            {editingNoteId === n.id ? (
                              <div className="mt-2 space-y-2">
                                <Textarea value={editText} onChange={(e) => setEditText(e.target.value)} />
                                <div className="flex gap-2">
                                  <Button size="xs" onClick={() => handleEditNote(n.id)}>
                                    {isFr ? 'Enregistrer' : 'Save'}
                                  </Button>
                                  <Button size="xs" variant="outline" onClick={() => setEditingNoteId(null)}>
                                    {isFr ? 'Annuler' : 'Cancel'}
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-200">{displayContent}</p>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
