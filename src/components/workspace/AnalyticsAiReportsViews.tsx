'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import {
  Sparkles,
  Send,
  Download,
  ShieldCheck,
  CheckCircle2,
  FileText,
  ArrowUpRight,
  Store,
  AlertTriangle,
  Activity,
  Briefcase,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  Tooltip as RechartsTooltip,
} from 'recharts';
import { useWorkspace } from './WorkspaceProvider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Feedback';
import type { StructuredAiResponse } from '@/lib/ai/assistant';
import { formatNum, formatPct, pluralize } from '@/lib/i18n-helpers';

export function AnalyticsBiView() {
  const { data, loading } = useWorkspace();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const t = useTranslations('modules.analytics');
  const tCat = useTranslations('common.categories');

  if (loading && !data) return <Skeleton className="h-96 w-full" />;
  if (!data) return null;

  const { requestsOverTime, usageByCategory, topConsumers, endpointActivity } = data.analytics;
  const activeSellers = data.sellers.filter((s) => s.requests > 0).length;
  const adoptionPct = data.sellers.length > 0 ? Math.round((activeSellers / data.sellers.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">{t('title')}</h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('subtitle')}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isFr ? 'Adoption API vendeurs' : 'Seller API Adoption'}
            </p>
            <p className="mt-1 text-2xl font-bold text-[#081A44] dark:text-white">
              {formatPct(adoptionPct, locale, 0)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {isFr
                ? `${formatNum(activeSellers, 'fr')} / ${formatNum(data.sellers.length, 'fr')} vendeurs actifs`
                : `${formatNum(activeSellers, 'en')} / ${formatNum(data.sellers.length, 'en')} sellers active`}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isFr ? 'Catégorie principale' : 'Leading Category'}
            </p>
            <p className="mt-1 text-2xl font-bold text-[#081A44] dark:text-white">
              {usageByCategory[0] ? tCat(usageByCategory[0].category as Parameters<typeof tCat>[0]) : '—'}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {isFr
                ? `${formatPct(usageByCategory[0]?.sharePct || 0, 'fr')} des appels totaux`
                : `${formatPct(usageByCategory[0]?.sharePct || 0, 'en')} of total calls`}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isFr ? 'Consommateur principal' : 'Top API Consumer'}
            </p>
            <p className="mt-1 truncate text-xl font-bold text-[#081A44] dark:text-white">
              {topConsumers[0]?.name || '—'}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {pluralize(topConsumers[0]?.requests || 0, locale, ['request', 'requests'], ['requête', 'requêtes'])}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>{isFr ? 'Évolution de la latence (P50 vs P95 ms)' : 'Latency Trend (P50 vs P95 ms)'}</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={requestsOverTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis dataKey="bucket" tick={{ fontSize: 10 }} stroke="#64748B" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748B" tickFormatter={(v: number) => `${v} ms`} width={54} />
                <RechartsTooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="p95Ms" stroke="#087CFF" fill="#087CFF" fillOpacity={0.18} name="P95 (ms)" />
                <Area type="monotone" dataKey="p50Ms" stroke="#16D5F3" fill="#16D5F3" fillOpacity={0.14} name="P50 (ms)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>{isFr ? 'Popularité des endpoints' : 'Endpoint Popularity'}</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={endpointActivity.slice(0, 6)} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#64748B" />
                <YAxis type="category" dataKey="endpoint" tick={{ fontSize: 10 }} width={145} stroke="#64748B" />
                <RechartsTooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="requests" fill="#155DFC" radius={[0, 6, 6, 0]} name={isFr ? 'Requêtes' : 'Requests'} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function AiAssistantView() {
  const { mode, basePath, data } = useWorkspace();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const t = useTranslations('modules.ai');
  const quickPrompts = t.raw('quickPrompts') as string[];

  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<Array<{ q: string; resp: StructuredAiResponse }>>([]);

  const ask = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    setLoading(true);
    try {
      const endpoint = mode === 'demo' ? '/api/demo/ai' : '/api/workspace/ai';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, locale: isFr ? 'fr' : 'en' }),
      });
      const json = await res.json();
      if (res.ok) {
        setHistory((prev) => [{ q: trimmed, resp: json as StructuredAiResponse }, ...prev]);
        setQuestion('');
      }
    } finally {
      setLoading(false);
    }
  };

  const openAlertsCount = (data?.alerts || []).filter(
    (a) => a.status !== 'resolved' && a.status !== 'false_positive'
  ).length;

  const starterCards = [
    {
      icon: Store,
      title: isFr ? 'Classement des vendeurs' : 'Top Active Sellers',
      stat: data
        ? pluralize(data.sellers.length, locale, ['seller tracked', 'sellers tracked'], ['vendeur suivi', 'vendeurs suivis'])
        : '—',
      desc: isFr
        ? 'Voir quels partenaires génèrent le plus de trafic et comparer leurs quotas.'
        : 'See which partners drive the highest API traffic and compare quota usage.',
      prompt: quickPrompts[0],
      tone: 'text-[#155DFC] bg-blue-50 dark:bg-blue-950/60 dark:text-[#16D5F3]',
    },
    {
      icon: AlertTriangle,
      title: isFr ? 'Expliquer l’alerte prioritaire' : 'Explain Priority Alert',
      stat: pluralize(openAlertsCount, locale, ['open alert', 'open alerts'], ['alerte ouverte', 'alertes ouvertes']),
      desc: isFr
        ? 'Obtenir un diagnostic clair de l’anomalie la plus urgente et des actions à mener.'
        : 'Get a plain-language breakdown of the highest-priority anomaly and next steps.',
      prompt: quickPrompts[1],
      tone: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-300',
    },
    {
      icon: Activity,
      title: isFr ? 'Comprendre les erreurs API' : 'Diagnose API Errors',
      stat: data ? `${formatPct(data.analytics.kpis.errorRate, locale)} ${isFr ? 'erreurs' : 'errors'}` : '—',
      desc: isFr
        ? 'Identifier quels endpoints et codes HTTP expliquent les échecs récents.'
        : 'Pinpoint which endpoints and status codes explain recent API failures.',
      prompt: quickPrompts[2],
      tone: 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-300',
    },
    {
      icon: Briefcase,
      title: isFr ? 'Synthèse pour la direction' : 'Executive Brief',
      stat:
        data?.analytics.platformHealth.healthScore !== null &&
        data?.analytics.platformHealth.healthScore !== undefined
          ? `${isFr ? 'Santé' : 'Health'} ${data.analytics.platformHealth.healthScore}/100`
          : isFr
            ? 'Prêt à générer'
            : 'Ready to generate',
      desc: isFr
        ? 'Produire un résumé clair et non technique prêt à partager en réunion.'
        : 'Generate a concise, non-technical summary ready to share with leadership.',
      prompt: quickPrompts[5] || quickPrompts[0],
      tone: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-300',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">{t('title')}</h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('subtitle')}</p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-slate-700 dark:border-blue-900/60 dark:bg-[#102044] dark:text-slate-200">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#155DFC] dark:text-[#16D5F3]" />
        <p>{t('safetyNote')}</p>
      </div>

      <Card>
        <CardContent className="space-y-4 p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void ask(question);
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <div className="flex-1">
              <Input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t('inputPlaceholder')}
              />
            </div>
            <Button type="submit" variant="primary" loading={loading}>
              <Send className="h-4 w-4" />
              {t('askButton')}
            </Button>
          </form>

          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                type="button"
                disabled={loading}
                onClick={() => void ask(qp)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#155DFC] hover:text-[#155DFC] dark:border-[#1D315C] dark:bg-[#08142E] dark:text-slate-200 cursor-pointer"
              >
                {qp}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Rich Visual Diagnostic Starter Cards (eliminates empty blank page!) */}
      {history.length === 0 ? (
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isFr ? 'Diagnostics rapides en un clic' : 'One-Click Visual Diagnostics'}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {starterCards.map((card, i) => {
              const Icon = card.icon;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={loading}
                  onClick={() => void ask(card.prompt)}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-[#155DFC] hover:shadow-md dark:border-[#1D315C] dark:bg-[#0B1733] dark:hover:border-[#16D5F3] cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.tone}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <Badge tone="neutral">{card.stat}</Badge>
                  </div>
                  <div className="mt-3">
                    <p className="flex items-center justify-between text-sm font-semibold text-[#081A44] group-hover:text-[#155DFC] dark:text-white dark:group-hover:text-[#16D5F3]">
                      <span>{card.title}</span>
                      <ArrowUpRight className="h-4 w-4 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {card.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Structured Evidence-Backed Responses */}
      <div className="space-y-4">
        {history.map((item, idx) => (
          <Card key={idx}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#155DFC] dark:text-[#16D5F3]" />
                  <span>{item.q}</span>
                </CardTitle>
                <Badge tone="cyan">
                  {item.resp.provider === 'deterministic'
                    ? isFr
                      ? 'Calculé sur données vérifiées'
                      : 'Verified Telemetry Engine'
                    : `${t('providerBadge')}: ${item.resp.modelName}`}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#1D315C] dark:bg-[#08142E]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#155DFC] dark:text-[#16D5F3]">
                  {t('sections.summary')}
                </p>
                <p className="mt-1.5 leading-relaxed text-[#081A44] dark:text-slate-100">{item.resp.summary}</p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {/* Verified Evidence with Visual Bars & Clean Long-Text Stacking */}
                <div className="rounded-xl border border-slate-200 p-4 dark:border-[#1D315C]">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {t('sections.evidence')}
                  </p>
                  <ul className="mt-2.5 space-y-2.5 text-xs">
                    {item.resp.evidence.map((ev, i) => {
                      const isLongValue = ev.value.length > 44;
                      return (
                        <li
                          key={i}
                          className="space-y-1 border-b border-slate-100 pb-2 last:border-0 last:pb-0 dark:border-[#1D315C]"
                        >
                          <div
                            className={
                              isLongValue
                                ? 'flex flex-col gap-0.5'
                                : 'flex items-baseline justify-between gap-3'
                            }
                          >
                            <span className="font-semibold text-[#081A44] dark:text-white">{ev.label}</span>
                            <span
                              className={
                                isLongValue
                                  ? 'leading-relaxed text-slate-600 dark:text-slate-300'
                                  : 'shrink-0 font-mono text-slate-600 dark:text-slate-300'
                              }
                            >
                              {ev.value}
                            </span>
                          </div>
                          {typeof ev.barPct === 'number' ? (
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#102044]">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#155DFC] to-[#16D5F3] transition-all duration-500"
                                style={{ width: `${Math.min(100, Math.max(4, ev.barPct))}%` }}
                              />
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Operational Impact + Actions + Deep-Link Buttons */}
                <div className="space-y-3.5 rounded-xl border border-slate-200 p-4 dark:border-[#1D315C]">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{t('sections.impact')}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">{item.resp.impact}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      {t('sections.actions')}
                    </p>
                    <ul className="mt-1.5 space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                      {item.resp.recommendedActions.map((act, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                          <span>{act}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {item.resp.suggestedLinks && item.resp.suggestedLinks.length > 0 ? (
                    <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-[#1D315C]">
                      {item.resp.suggestedLinks.map((lnk, i) => (
                        <Link
                          key={i}
                          href={`${basePath}${lnk.href}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-xs font-medium text-[#155DFC] transition-colors hover:bg-blue-100 dark:border-blue-900 dark:bg-[#102044] dark:text-[#16D5F3]"
                        >
                          <span>{lnk.label}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                <strong>{t('sections.limitations')}:</strong> {item.resp.confidenceLimitations}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ReportsView() {
  const { data } = useWorkspace();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const t = useTranslations('modules.reports');

  if (!data) return null;

  const downloadReport = (type: 'executive' | 'sellers' | 'security' | 'quotas') => {
    const k = data.analytics.kpis;
    let content = '';
    let filename = `api-intelligence-${type}-report.md`;

    if (type === 'executive') {
      content = [
        `# ${isFr ? 'Rapport exécutif API Intelligence Hub' : 'API Intelligence Hub — Executive Report'}`,
        `Date: ${new Date().toISOString()}`,
        `${isFr ? 'Total requêtes' : 'Total Requests'}: ${k.totalRequests} | ${isFr ? 'Succès' : 'Success Rate'}: ${k.successRate}% | ${isFr ? 'Erreurs' : 'Error Rate'}: ${k.errorRate}% | P95: ${k.p95LatencyMs} ms`,
        `${isFr ? 'Vendeurs connectés' : 'Connected Sellers'}: ${k.connectedSellers} | ${isFr ? 'Consommateurs actifs' : 'Active Consumers'}: ${k.activeConsumers} | ${isFr ? 'Alertes ouvertes' : 'Open Alerts'}: ${k.openAlerts}`,
        '',
        `## ${isFr ? 'Endpoints principaux' : 'Top Endpoints'}`,
        ...data.analytics.endpointActivity.map((e) => `- ${e.method} ${e.endpoint} (${e.requests} req, ${e.errorRate}% err, P95 ${e.p95Ms}ms)`),
      ].join('\n');
    } else if (type === 'sellers') {
      filename = 'seller-health-report.csv';
      content = [
        'sellerId,name,status,requests,successRate,quotaUsagePct,healthScore',
        ...data.sellers.map((s) => `${s.externalSellerId},"${s.name}",${s.status},${s.requests},${s.successRate},${s.quotaUsagePct},${s.health.healthScore ?? 'insufficient_data'}`),
      ].join('\n');
    } else if (type === 'security') {
      content = [
        `# ${isFr ? 'Rapport Sécurité & Anomalies' : 'Security & Anomaly Report'} (${new Date().toISOString()})`,
        `${isFr ? 'Alertes ouvertes' : 'Open Alerts'}: ${data.alerts.filter((a) => a.status !== 'resolved').length}`,
        ...data.alerts.map((a) => `- [${a.severity.toUpperCase()}][${a.status}] ${isFr ? a.titleFr : a.titleEn} — ${isFr ? a.summaryFr : a.summaryEn}`),
      ].join('\n');
    } else {
      content = JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          policies: data.policies,
          simulations: data.simulations,
        },
        null,
        2
      );
      filename = 'policy-quotas-report.json';
    }

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const reports = [
    {
      id: 'executive' as const,
      titleEn: 'Executive Operational Summary',
      titleFr: 'Synthèse opérationnelle direction',
      descEn: 'KPI snapshot, health score, and top endpoints formatted for leadership review.',
      descFr: 'Vue synthétique des indicateurs clés, du score de santé et des endpoints principaux.',
      format: 'Markdown (.md)',
    },
    {
      id: 'sellers' as const,
      titleEn: 'Seller Health & Adoption Directory',
      titleFr: 'Annuaire santé et adoption vendeurs',
      descEn: 'Spreadsheet-ready CSV export covering every seller’s traffic, quota, and health.',
      descFr: 'Export tableur CSV incluant volume, quota et score de santé de chaque vendeur.',
      format: 'CSV (.csv)',
    },
    {
      id: 'security' as const,
      titleEn: 'Security & Anomaly Investigation Digest',
      titleFr: 'Synthèse sécurité et anomalies',
      descEn: 'Summary of detected anomalies, severity levels, and current triage statuses.',
      descFr: 'Récapitulatif des anomalies détectées, niveaux de sévérité et statuts d’enquête.',
      format: 'Markdown (.md)',
    },
    {
      id: 'quotas' as const,
      titleEn: 'API Policies & Historical Simulations',
      titleFr: 'Politiques API et simulations historiques',
      descEn: 'Structured JSON snapshot of policy rules, versions, and simulation outcomes.',
      descFr: 'Archive JSON structurée des politiques configurées, versions et simulations.',
      format: 'JSON (.json)',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">{t('title')}</h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('subtitle')}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {reports.map((r) => (
          <Card key={r.id}>
            <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#081A44] dark:text-white">
                    {isFr ? r.titleFr : r.titleEn}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {isFr ? r.descFr : r.descEn}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-400">{r.format}</p>
                </div>
              </div>
              <Button variant="outline" size="sm" className="shrink-0" onClick={() => downloadReport(r.id)}>
                <Download className="h-3.5 w-3.5" />
                {t('generate')}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
