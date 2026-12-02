'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import {
  Activity,
  Users,
  Store,
  CheckCircle2,
  AlertTriangle,
  Gauge,
  BellRing,
  Plug,
  Download,
  Sparkles,
  ArrowUpRight,
  UploadCloud,
  Eye,
  Sliders,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  Tooltip as RechartsTooltip,
} from 'recharts';
import { useWorkspace } from './WorkspaceProvider';
import { DemoStoryGuide } from './DemoStoryGuide';
import { HealthScoreRing } from '@/components/visuals/Illustrations';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, severityTone } from '@/components/ui/Badge';
import { DateRangeSelector } from '@/components/ui/Controls';
import { SidePanel } from '@/components/ui/Modal';
import { Skeleton, EmptyState, ErrorState } from '@/components/ui/Feedback';
import { cn, formatCompactNumber } from '@/lib/utils';
import {
  formatNum,
  formatPct,
  pluralize,
  localizeBusinessCategory,
  localizeRuleCode,
  localizeScenario,
  localizeSeverity,
} from '@/lib/i18n-helpers';
import type { DemoScenarioId } from '@/lib/demo/engine';

function downloadTextFile(filename: string, content: string, mime = 'text/csv') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function getSpeedAssessment(p95Ms: number, isFr: boolean) {
  if (p95Ms <= 0) {
    return {
      label: isFr ? 'En attente' : 'Pending',
      tone: 'neutral' as const,
      hint: isFr ? 'Aucune donnée de latence' : 'No latency samples yet',
    };
  }
  if (p95Ms <= 450) {
    return {
      label: isFr ? 'Rapide' : 'Fast',
      tone: 'emerald' as const,
      hint: isFr ? 'Réponse fluide pour 95 % des appels' : 'Smooth response for 95% of calls',
    };
  }
  if (p95Ms <= 800) {
    return {
      label: isFr ? 'Correcte' : 'Moderate',
      tone: 'amber' as const,
      hint: isFr ? 'Ralentissement ponctuel à surveiller' : 'Occasional slowdowns to watch',
    };
  }
  return {
    label: isFr ? 'Ralentie' : 'Slow',
    tone: 'rose' as const,
    hint: isFr ? 'Temps de réponse dégradé' : 'Degraded response latency',
  };
}

export function OverviewView() {
  const { data, loading, error, range, setRange, viewMode, setViewMode, basePath, mode, refresh } =
    useWorkspace();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const tKpi = useTranslations('dashboard.kpis');
  const tCharts = useTranslations('dashboard.charts');
  const tExec = useTranslations('dashboard.executiveSummary');
  const tCat = useTranslations('common.categories');
  const tActions = useTranslations('common.actions');
  const [evidenceOpen, setEvidenceOpen] = useState(false);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <ErrorState
        title={isFr ? 'Erreur de chargement' : 'Unable to load dashboard'}
        description={error || (isFr ? 'Erreur inconnue' : 'Unknown error')}
        action={<Button onClick={() => refresh()}>{tActions('refresh')}</Button>}
      />
    );
  }

  const { kpis, requestsOverTime, usageByCategory, topConsumers, endpointActivity, platformHealth } =
    data.analytics;
  const openAlerts = data.alerts.filter((a) => a.status !== 'resolved' && a.status !== 'false_positive');
  const highSeverityCount = openAlerts.filter((a) => a.severity === 'high' || a.severity === 'critical').length;
  const topSellers = [...data.sellers].sort((a, b) => b.requests - a.requests);
  const topSeller = topSellers[0];
  const speed = getSpeedAssessment(kpis.p95LatencyMs, isFr);

  const reliabilityGood = kpis.successRate >= 95;
  const reliabilityWarn = kpis.successRate >= 88 && kpis.successRate < 95;

  const executiveSummaryText =
    kpis.totalRequests === 0
      ? isFr
        ? 'Aucun événement API n’a encore été ingéré sur cette période. Importez un fichier CSV/JSON/JSONL ou connectez un webhook pour démarrer l’analyse.'
        : 'No API events have been ingested in this window yet. Upload a CSV/JSON/JSONL log export or configure an authenticated webhook to begin monitoring.'
      : isFr
        ? `${formatNum(kpis.totalRequests, 'fr')} requêtes API observées sur ${pluralize(kpis.connectedSellers, 'fr', ['seller', 'sellers'], ['vendeur', 'vendeurs'])} et ${pluralize(kpis.activeConsumers, 'fr', ['consumer', 'consumers'], ['consommateur', 'consommateurs'])} (fiabilité : ${formatPct(kpis.successRate, 'fr')}, latence P95 : ${formatNum(kpis.p95LatencyMs, 'fr')} ms). ${openAlerts.length === 0 ? 'Aucune alerte ouverte sur cette période.' : `${pluralize(openAlerts.length, 'fr', ['open alert', 'open alerts'], ['alerte ouverte', 'alertes ouvertes'])} dont ${highSeverityCount} de sévérité élevée ou critique.`}${topSeller && topSeller.requests > 0 ? ` Vendeur le plus actif : ${topSeller.name} (${formatNum(topSeller.requests, 'fr')} req).` : ''}`
        : `${formatNum(kpis.totalRequests, 'en')} API requests observed across ${pluralize(kpis.connectedSellers, 'en', ['seller', 'sellers'], ['vendeur', 'vendeurs'])} and ${pluralize(kpis.activeConsumers, 'en', ['active consumer', 'active consumers'], ['consommateur actif', 'consommateurs actifs'])} (${formatPct(kpis.successRate, 'en')} success rate, ${formatNum(kpis.p95LatencyMs, 'en')} ms P95 latency). ${openAlerts.length === 0 ? 'No open alerts in this window.' : `${pluralize(openAlerts.length, 'en', ['open alert', 'open alerts'], ['alerte ouverte', 'alertes ouvertes'])} including ${highSeverityCount} high/critical.`}${topSeller && topSeller.requests > 0 ? ` Highest-volume seller: ${topSeller.name} (${formatNum(topSeller.requests, 'en')} req).` : ''}`;

  const technicalKpiCards = [
    { label: tKpi('totalRequests'), value: formatCompactNumber(kpis.totalRequests, locale), icon: Activity, tone: 'text-[#155DFC] dark:text-[#16D5F3]' },
    { label: tKpi('activeConsumers'), value: formatNum(kpis.activeConsumers, locale), icon: Users, tone: 'text-[#087CFF]' },
    { label: tKpi('connectedSellers'), value: formatNum(kpis.connectedSellers, locale), icon: Store, tone: 'text-[#155DFC]' },
    { label: tKpi('successRate'), value: formatPct(kpis.successRate, locale), icon: CheckCircle2, tone: 'text-emerald-600 dark:text-emerald-400' },
    { label: tKpi('errorRate'), value: formatPct(kpis.errorRate, locale), icon: AlertTriangle, tone: kpis.errorRate > 5 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-300' },
    { label: tKpi('p95Latency'), value: `${formatNum(kpis.p95LatencyMs, locale)} ms`, icon: Gauge, tone: kpis.p95LatencyMs > 700 ? 'text-amber-600 dark:text-amber-400' : 'text-[#081A44] dark:text-white' },
    { label: tKpi('openAlerts'), value: formatNum(kpis.openAlerts, locale), icon: BellRing, tone: kpis.openAlerts > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600' },
    { label: tKpi('activeIntegrations'), value: formatNum(kpis.activeIntegrations, locale), icon: Plug, tone: 'text-cyan-600 dark:text-[#16D5F3]' },
  ];

  const exportCsv = () => {
    const header = 'bucket,requests,errors,errorRatePct,authErrors,p50Ms,p95Ms';
    const rows = requestsOverTime.map(
      (r) => `${r.bucket},${r.requests},${r.errors},${r.errorRate},${r.authErrors},${r.p50Ms},${r.p95Ms}`
    );
    downloadTextFile(`api-intelligence-overview-${range}.csv`, [header, ...rows].join('\n'));
  };

  return (
    <div className="space-y-6">
      {/* Header Controls + Business / Technical View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">
            {isFr ? "Tableau de bord d'intelligence API" : 'API Intelligence Overview'}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {mode === 'demo' && data.scenario
              ? isFr
                ? `Scénario actif : ${localizeScenario(data.scenario, 'fr')}`
                : `Active Demo Scenario: ${localizeScenario(data.scenario, 'en')}`
              : isFr
                ? 'Métriques calculées en direct sur les événements PostgreSQL de votre organisation'
                : 'Metrics computed directly from your organization’s PostgreSQL telemetry'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Dual-Mode Toggle: Simple/Business vs Technical */}
          <div
            role="group"
            aria-label={isFr ? 'Mode de lecture du tableau de bord' : 'Dashboard display mode'}
            className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs dark:border-[#1D315C] dark:bg-[#0B1733]"
          >
            <button
              type="button"
              onClick={() => setViewMode('simple')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition-colors cursor-pointer',
                viewMode === 'simple'
                  ? 'bg-[#155DFC] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#081A44] dark:text-slate-300 dark:hover:text-white'
              )}
            >
              <Eye className="h-3.5 w-3.5" />
              {isFr ? 'Mode Clair' : 'Business View'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('technical')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition-colors cursor-pointer',
                viewMode === 'technical'
                  ? 'bg-[#081A44] text-white shadow-xs dark:bg-[#16D5F3] dark:text-[#081A44]'
                  : 'text-slate-600 hover:text-[#081A44] dark:text-slate-300 dark:hover:text-white'
              )}
            >
              <Sliders className="h-3.5 w-3.5" />
              {isFr ? 'Mode Technique' : 'Technical View'}
            </button>
          </div>
          <DateRangeSelector value={range} onChange={setRange} />
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" />
            {tActions('exportCsv')}
          </Button>
        </div>
      </div>

      {/* Empty org prompt for fresh authenticated workspace */}
      {mode === 'authenticated' && kpis.totalRequests === 0 ? (
        <EmptyState
          icon={<UploadCloud className="h-6 w-6" />}
          title={isFr ? 'Votre espace isolé est prêt' : 'Your isolated workspace is ready'}
          description={
            isFr
              ? "Importez vos journaux API (CSV, JSON, JSONL), connectez un webhook authentifié ou chargez le jeu de données d'exemple pour explorer les analyses."
              : 'Upload CSV, JSON, or JSONL API logs, connect an authenticated webhook, or load the labeled starter sample dataset to populate your workspace.'
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/dashboard/ingestion">
                <Button variant="primary" size="sm">
                  {isFr ? 'Importer des journaux API' : 'Import API Logs'}
                </Button>
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await fetch('/api/ingest/synthetic', { method: 'POST' });
                  await refresh();
                }}
              >
                {isFr ? "Charger le jeu d'exemple" : 'Load Starter Sample Dataset'}
              </Button>
            </div>
          }
        />
      ) : null}

      {/* Hero Executive Card with Animated Health Score Ring */}
      <Card className="border-blue-200/80 bg-gradient-to-r from-blue-50/80 via-white to-cyan-50/40 dark:border-blue-900/60 dark:from-[#0E1E45] dark:via-[#0B1733] dark:to-[#0C1D3D]">
        <CardContent className="flex flex-col items-center justify-between gap-5 p-5 md:flex-row">
          <div className="shrink-0">
            <HealthScoreRing
              score={platformHealth.healthScore}
              status={platformHealth.healthStatus}
              size={112}
            />
          </div>

          <div className="min-w-0 flex-1 space-y-2 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <Sparkles className="h-4 w-4 text-[#155DFC] dark:text-[#16D5F3]" />
              <span className="text-xs font-semibold uppercase tracking-wider text-[#155DFC] dark:text-[#16D5F3]">
                {tExec('title')}
              </span>
              <Badge tone={openAlerts.length === 0 ? 'emerald' : highSeverityCount > 0 ? 'rose' : 'amber'}>
                {openAlerts.length === 0
                  ? isFr
                    ? 'Tout fonctionne normalement'
                    : 'All Systems Nominal'
                  : highSeverityCount > 0
                    ? isFr
                      ? 'Point prioritaire détecté'
                      : 'Priority Attention Needed'
                    : isFr
                      ? 'À surveiller'
                      : 'Items to Monitor'}
              </Badge>
            </div>
            <p className="text-sm leading-relaxed text-[#081A44] dark:text-slate-100">
              {executiveSummaryText}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 text-[11px] text-slate-600 dark:text-slate-300 md:justify-start">
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/80 px-2.5 py-0.5 dark:border-[#1D315C] dark:bg-[#08142E]">
                <Clock className="h-3 w-3 text-[#155DFC] dark:text-[#16D5F3]" />
                {isFr
                  ? `Rapidité : ${speed.label} (${formatNum(kpis.p95LatencyMs, 'fr')} ms)`
                  : `Speed: ${speed.label} (${formatNum(kpis.p95LatencyMs, 'en')} ms)`}
              </span>
              {topSeller && topSeller.requests > 0 ? (
                <Link
                  href={`${basePath}/sellers/${topSeller.id}`}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/80 px-2.5 py-0.5 hover:border-[#155DFC] dark:border-[#1D315C] dark:bg-[#08142E]"
                >
                  <Store className="h-3 w-3 text-[#155DFC] dark:text-[#16D5F3]" />
                  {isFr ? `N°1 : ${topSeller.name}` : `Top Seller: ${topSeller.name}`}
                </Link>
              ) : null}
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/80 px-2.5 py-0.5 dark:border-[#1D315C] dark:bg-[#08142E]">
                <ShieldCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                {tExec('subtitle')}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap justify-center gap-2 md:flex-col">
            <Button variant="outline" size="sm" onClick={() => setEvidenceOpen(true)}>
              {tExec('viewEvidence')}
            </Button>
            <Link href={`${basePath}/ai`}>
              <Button variant="primary" size="sm" className="w-full">
                {isFr ? "Ouvrir l'Assistant IA" : 'Ask AI Assistant'}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Interactive 3-Step Demo Story Guide */}
      {mode === 'demo' && data.scenario ? (
        <DemoStoryGuide scenario={data.scenario as DemoScenarioId} />
      ) : null}

      {/* KPI Section: 4 Plain-Language Business Pulse Cards (Simple) OR 8 Engineering KPIs (Technical) */}
      {viewMode === 'simple' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {isFr ? 'Activité API' : 'API Activity'}
                </p>
                <Badge tone="blue">{isFr ? 'Actif' : 'Active'}</Badge>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-[#081A44] dark:text-white">
                {formatNum(kpis.totalRequests, locale)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {isFr
                  ? `${formatNum(kpis.connectedSellers, 'fr')} vendeurs · ${formatNum(kpis.activeConsumers, 'fr')} partenaires`
                  : `${formatNum(kpis.connectedSellers, 'en')} sellers · ${formatNum(kpis.activeConsumers, 'en')} partners`}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {isFr ? 'Fiabilité globale' : 'Overall Reliability'}
                </p>
                <Badge tone={reliabilityGood ? 'emerald' : reliabilityWarn ? 'amber' : 'rose'}>
                  {reliabilityGood
                    ? isFr
                      ? 'Excellent'
                      : 'Healthy'
                    : reliabilityWarn
                      ? isFr
                        ? 'À surveiller'
                        : 'Watch'
                      : isFr
                        ? 'Dégradé'
                        : 'Degraded'}
                </Badge>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-[#081A44] dark:text-white">
                {formatPct(kpis.successRate, locale)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {isFr
                  ? `${formatPct(kpis.errorRate, 'fr')} d'appels en erreur sur la période`
                  : `${formatPct(kpis.errorRate, 'en')} error rate over selected window`}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {isFr ? 'Rapidité de réponse' : 'Response Speed'}
                </p>
                <Badge tone={speed.tone}>{speed.label}</Badge>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-[#081A44] dark:text-white">
                {formatNum(kpis.p95LatencyMs, locale)} ms
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{speed.hint}</p>
            </CardContent>
          </Card>

          <Link href={`${basePath}/alerts`} className="block">
            <Card className="h-full transition-colors hover:border-[#155DFC] dark:hover:border-[#16D5F3]">
              <CardContent className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {isFr ? "Points d'attention" : 'Items to Review'}
                  </p>
                  <Badge tone={openAlerts.length === 0 ? 'emerald' : highSeverityCount > 0 ? 'rose' : 'amber'}>
                    {openAlerts.length === 0
                      ? isFr
                        ? 'RAS'
                        : 'Clear'
                      : highSeverityCount > 0
                        ? isFr
                          ? 'Action requise'
                          : 'Action Needed'
                        : isFr
                          ? 'À vérifier'
                          : 'Review'}
                  </Badge>
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight text-[#081A44] dark:text-white">
                  {openAlerts.length === 0
                    ? isFr
                      ? 'Aucune alerte'
                      : 'No Alerts'
                    : pluralize(openAlerts.length, locale, ['alert', 'alerts'], ['alerte', 'alertes'])}
                </p>
                <p className="mt-1 text-xs font-medium text-[#155DFC] dark:text-[#16D5F3]">
                  {isFr ? 'Voir les explications →' : 'Inspect explanations →'}
                </p>
              </CardContent>
            </Card>
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {technicalKpiCards.map((card, i) => {
            const Icon = card.icon;
            return (
              <Card key={i}>
                <CardContent className="flex items-start justify-between p-5">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{card.label}</p>
                    <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#081A44] dark:text-white">
                      {card.value}
                    </p>
                  </div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 dark:bg-[#102044]">
                    <Icon className={`h-4 w-4 ${card.tone}`} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Primary Charts Row 1 — Properly Scaled with Legends and Units */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>{tCharts('requestsOverTime')}</CardTitle>
            <CardDescription>
              {isFr
                ? "Volume d'appels API reçus comparé au nombre d'erreurs"
                : 'Total API request volume compared against failed calls'}
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={requestsOverTime} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="reqFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#155DFC" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#155DFC" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis dataKey="bucket" tick={{ fontSize: 11 }} stroke="#64748B" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748B" width={46} />
                <RechartsTooltip
                  contentStyle={{ borderRadius: 12, fontSize: 12, borderColor: '#CBD5E1' }}
                />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                <Area
                  type="monotone"
                  dataKey="requests"
                  stroke="#155DFC"
                  strokeWidth={2.2}
                  fill="url(#reqFill)"
                  name={isFr ? 'Requêtes totales' : 'Total Requests'}
                />
                <Area
                  type="monotone"
                  dataKey="errors"
                  stroke="#E11D48"
                  strokeWidth={2}
                  fillOpacity={0}
                  name={isFr ? 'Appels en erreur' : 'Failed Calls'}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Chart 2: FIXED Dual-Scale Error Rate (%) + Auth/Rate Events (count) — NO p95Ms mixing! */}
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>
              {isFr ? 'Fiabilité & événements de sécurité' : `${tCharts('errorRateTrends')} & ${tCharts('securityEvents')}`}
            </CardTitle>
            <CardDescription>
              {isFr
                ? "Taux d'erreur (%) à gauche · Échecs d'authentification / limites (401, 403, 429) à droite"
                : 'Error rate (%) on left axis · Auth & rate-limit events (401/403/429) on right axis'}
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={requestsOverTime} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis dataKey="bucket" tick={{ fontSize: 11 }} stroke="#64748B" />
                <YAxis
                  yAxisId="pct"
                  tick={{ fontSize: 11 }}
                  stroke="#E11D48"
                  width={44}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <YAxis
                  yAxisId="count"
                  orientation="right"
                  tick={{ fontSize: 11 }}
                  stroke="#D97706"
                  width={36}
                  allowDecimals={false}
                />
                <RechartsTooltip
                  contentStyle={{ borderRadius: 12, fontSize: 12, borderColor: '#CBD5E1' }}
                />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                <Line
                  yAxisId="pct"
                  type="monotone"
                  dataKey="errorRate"
                  stroke="#E11D48"
                  strokeWidth={2.2}
                  dot={{ r: 2.5 }}
                  name={isFr ? "Taux d'erreur (%)" : 'Error Rate (%)'}
                />
                <Line
                  yAxisId="count"
                  type="monotone"
                  dataKey="authErrors"
                  stroke="#F59E0B"
                  strokeWidth={2.2}
                  dot={{ r: 2.5 }}
                  name={isFr ? 'Événements auth / limites' : 'Auth / Rate Events'}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Mode Clair: Crystal-Clear Business Summary (Top Sellers + Priority Alerts) */}
      {viewMode === 'simple' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="min-w-0 lg:col-span-7">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>{isFr ? 'Vendeurs les plus actifs' : 'Most Active Sellers'}</CardTitle>
                <CardDescription>
                  {isFr
                    ? 'Cliquez sur un partenaire pour ouvrir sa fiche détaillée'
                    : 'Click any seller to inspect usage, health, and quota headroom'}
                </CardDescription>
              </div>
              <Link
                href={`${basePath}/sellers`}
                className="shrink-0 text-xs font-medium text-[#155DFC] hover:underline dark:text-[#16D5F3]"
              >
                {isFr ? 'Tous les vendeurs →' : 'All Sellers →'}
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {topSellers.slice(0, 6).map((seller) => {
                const quotaPct = seller.quotaUsagePct;
                const barTone =
                  quotaPct >= 85
                    ? 'bg-rose-500'
                    : quotaPct >= 60
                      ? 'bg-amber-500'
                      : 'bg-[#155DFC] dark:bg-[#16D5F3]';
                return (
                  <Link
                    key={seller.id}
                    href={`${basePath}/sellers/${seller.id}`}
                    className="block rounded-xl border border-slate-200/80 p-3 transition-colors hover:border-[#155DFC] dark:border-[#1D315C] dark:hover:border-[#16D5F3]"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#081A44] dark:text-white">{seller.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {localizeBusinessCategory(seller.businessCategory, locale)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-semibold text-[#081A44] dark:text-white">
                          {formatNum(seller.requests, locale)} {isFr ? 'req' : 'req'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {isFr ? `Quota : ${formatPct(quotaPct, 'fr', 0)}` : `Quota: ${formatPct(quotaPct, 'en', 0)}`}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#102044]">
                      <div
                        className={`h-full rounded-full transition-all ${barTone}`}
                        style={{ width: `${Math.min(100, Math.max(3, quotaPct))}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </CardContent>
          </Card>

          <Card className="min-w-0 lg:col-span-5">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>{isFr ? 'Alertes prioritaires' : 'Priority Open Alerts'}</CardTitle>
                <CardDescription>
                  {isFr ? 'Expliquées en langage clair' : 'Plain-language anomaly triage'}
                </CardDescription>
              </div>
              <Link href={`${basePath}/alerts`} className="text-xs font-medium text-[#155DFC] hover:underline dark:text-[#16D5F3]">
                {isFr ? 'Tout voir →' : 'View All →'}
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {openAlerts.length === 0 ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 text-center dark:border-emerald-900/60 dark:bg-emerald-950/20">
                  <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                  <p className="mt-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                    {isFr ? 'Aucune anomalie active' : 'No Active Anomalies'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-emerald-700 dark:text-emerald-300/80">
                    {isFr
                      ? 'Toutes les intégrations respectent leurs comportements habituels.'
                      : 'All integrations are operating within normal baselines.'}
                  </p>
                </div>
              ) : (
                openAlerts.slice(0, 4).map((a) => (
                  <Link
                    key={a.id}
                    href={`${basePath}/alerts?selected=${encodeURIComponent(a.id)}`}
                    className="block rounded-xl border border-slate-200 p-3 transition-colors hover:border-[#155DFC] dark:border-[#1D315C] dark:hover:border-[#16D5F3]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={severityTone(a.severity)} dot>
                        {localizeSeverity(a.severity, locale)}
                      </Badge>
                      <span className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {localizeRuleCode(a.ruleCode, locale)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-[#081A44] dark:text-white">
                      {isFr ? a.titleFr : a.titleEn}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                      {isFr ? a.summaryFr : a.summaryEn}
                    </p>
                  </Link>
                ))
              )}
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setViewMode('technical')}
                  className="text-xs font-medium text-slate-500 hover:text-[#155DFC] dark:text-slate-400 dark:hover:text-[#16D5F3] cursor-pointer"
                >
                  {isFr
                    ? 'Besoin des latences P50/P95 et des endpoints ? Passer en Mode Technique →'
                    : 'Need P50/P95 latency charts and endpoints? Switch to Technical View →'}
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <>
          {/* Technical Mode Row 2: Dedicated Latency Chart (ms) + Usage by Category */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>{tCharts('responseLatency')}</CardTitle>
                <CardDescription>
                  {isFr
                    ? 'Temps de réponse médian (P50) et 95e centile (P95) en millisecondes'
                    : 'Median (P50) and 95th-percentile (P95) response latency in milliseconds'}
                </CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={requestsOverTime} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                    <XAxis dataKey="bucket" tick={{ fontSize: 11 }} stroke="#64748B" />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      stroke="#64748B"
                      width={52}
                      tickFormatter={(v: number) => `${v} ms`}
                    />
                    <RechartsTooltip
                      contentStyle={{ borderRadius: 12, fontSize: 12, borderColor: '#CBD5E1' }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                    <Line
                      type="monotone"
                      dataKey="p95Ms"
                      stroke="#087CFF"
                      strokeWidth={2.2}
                      dot={false}
                      name="P95 (ms)"
                    />
                    <Line
                      type="monotone"
                      dataKey="p50Ms"
                      stroke="#16D5F3"
                      strokeWidth={2}
                      dot={false}
                      name="P50 (ms)"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>{tCharts('usageByCategory')}</CardTitle>
                <CardDescription>
                  {isFr
                    ? 'Classification automatique des appels par fonction métier'
                    : 'Automatic classification of calls by business function'}
                </CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={usageByCategory.slice(0, 8).map((c) => ({
                      ...c,
                      label: tCat(c.category as Parameters<typeof tCat>[0]),
                    }))}
                    layout="vertical"
                    margin={{ left: 16, right: 12 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                    <XAxis type="number" tick={{ fontSize: 11 }} stroke="#64748B" />
                    <YAxis type="category" dataKey="label" tick={{ fontSize: 11 }} width={110} stroke="#64748B" />
                    <RechartsTooltip
                      contentStyle={{ borderRadius: 12, fontSize: 12, borderColor: '#CBD5E1' }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar
                      dataKey="requests"
                      fill="#155DFC"
                      radius={[0, 6, 6, 0]}
                      name={isFr ? 'Requêtes' : 'Requests'}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Technical Mode Row 3: Top Consumers + Top Endpoints & Active Alerts */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="min-w-0 lg:col-span-7">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{tCharts('endpointActivity')}</CardTitle>
                <Link href={`${basePath}/events`} className="text-xs font-medium text-[#155DFC] hover:underline dark:text-[#16D5F3]">
                  {isFr ? 'Explorateur →' : 'Event Explorer →'}
                </Link>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-[#1D315C] dark:text-slate-400">
                      <th className="py-2 pr-3 font-medium">Endpoint</th>
                      <th className="py-2 px-2 font-medium">{isFr ? 'Catégorie' : 'Category'}</th>
                      <th className="py-2 px-2 text-right font-medium">{isFr ? 'Requêtes' : 'Requests'}</th>
                      <th className="py-2 px-2 text-right font-medium">{isFr ? 'Erreurs' : 'Error %'}</th>
                      <th className="py-2 pl-2 text-right font-medium">P95</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#1D315C]">
                    {endpointActivity.slice(0, 7).map((ep, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 pr-3 font-mono text-[11px] text-[#081A44] dark:text-slate-100">
                          <span className="mr-1.5 rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]">
                            {ep.method}
                          </span>
                          {ep.endpoint}
                        </td>
                        <td className="py-2.5 px-2">
                          <Badge tone="neutral">{tCat(ep.category as Parameters<typeof tCat>[0])}</Badge>
                        </td>
                        <td className="py-2.5 px-2 text-right font-semibold">{formatNum(ep.requests, locale)}</td>
                        <td className="py-2.5 px-2 text-right">{formatPct(ep.errorRate, locale)}</td>
                        <td className="py-2.5 pl-2 text-right font-mono">{formatNum(ep.p95Ms, locale)} ms</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            <Card className="min-w-0 lg:col-span-5">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{tCharts('topConsumers')}</CardTitle>
                <Link href={`${basePath}/sellers`} className="text-xs font-medium text-[#155DFC] hover:underline dark:text-[#16D5F3]">
                  {isFr ? 'Voir vendeurs →' : 'View Sellers →'}
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {topConsumers.slice(0, 6).map((c) => (
                  <div key={c.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-[#081A44] dark:text-white">{c.name}</span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        {formatNum(c.requests, locale)} req · {formatPct(c.quotaPct, locale, 0)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#102044]">
                      <div
                        className={`h-full rounded-full ${
                          c.quotaPct >= 85 ? 'bg-amber-500' : 'bg-[#155DFC] dark:bg-[#16D5F3]'
                        }`}
                        style={{ width: `${Math.min(100, c.quotaPct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Underlying Evidence SidePanel — 100% Localized EN / FR */}
      <SidePanel
        open={evidenceOpen}
        onClose={() => setEvidenceOpen(false)}
        title={tExec('evidenceDrawerTitle')}
        description={tExec('subtitle')}
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#1D315C] dark:bg-[#08142E]">
            <p className="font-semibold text-[#081A44] dark:text-white">
              {isFr ? 'Indicateurs vérifiés' : 'Verified Computed Figures'}
            </p>
            <ul className="mt-2.5 space-y-2 text-slate-600 dark:text-slate-300">
              <li className="flex items-center justify-between">
                <span>{isFr ? 'Total requêtes' : 'Total Requests'}</span>
                <strong className="text-[#081A44] dark:text-white">{formatNum(kpis.totalRequests, locale)}</strong>
              </li>
              <li className="flex items-center justify-between">
                <span>{isFr ? 'Taux de succès / Erreur' : 'Success Rate / Error Rate'}</span>
                <strong className="text-[#081A44] dark:text-white">
                  {formatPct(kpis.successRate, locale)} · {formatPct(kpis.errorRate, locale)}
                </strong>
              </li>
              <li className="flex items-center justify-between">
                <span>{isFr ? 'Latence P50 / P95 / P99' : 'P50 / P95 / P99 Latency'}</span>
                <strong className="font-mono text-[#081A44] dark:text-white">
                  {formatNum(platformHealth.p50LatencyMs, locale)} / {formatNum(platformHealth.p95LatencyMs, locale)} / {formatNum(platformHealth.p99LatencyMs, locale)} ms
                </strong>
              </li>
              <li className="flex items-center justify-between">
                <span>{isFr ? 'Alertes ouvertes' : 'Open Alerts'}</span>
                <strong className="text-[#081A44] dark:text-white">{formatNum(openAlerts.length, locale)}</strong>
              </li>
            </ul>
          </div>
          <div>
            <p className="mb-2 font-semibold text-[#081A44] dark:text-white">
              {isFr ? 'Alertes actives justificatives' : 'Supporting Active Alerts'}
            </p>
            {openAlerts.length === 0 ? (
              <p className="rounded-lg border border-slate-200 p-3 text-slate-500 dark:border-[#1D315C]">
                {isFr ? 'Aucune alerte active sur cette période.' : 'No active alerts in this window.'}
              </p>
            ) : (
              <div className="space-y-2">
                {openAlerts.map((a) => (
                  <Link
                    key={a.id}
                    href={`${basePath}/alerts?selected=${encodeURIComponent(a.id)}`}
                    onClick={() => setEvidenceOpen(false)}
                    className="block rounded-lg border border-slate-200 p-3 transition-colors hover:border-[#155DFC] dark:border-[#1D315C]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={severityTone(a.severity)} dot>
                        {localizeSeverity(a.severity, locale)}
                      </Badge>
                      <span className="text-[11px] text-slate-400">{localizeRuleCode(a.ruleCode, locale)}</span>
                    </div>
                    <p className="mt-1.5 font-semibold text-[#081A44] dark:text-white">{isFr ? a.titleFr : a.titleEn}</p>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">{isFr ? a.detectionReasonFr : a.detectionReasonEn}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </SidePanel>
    </div>
  );
}
