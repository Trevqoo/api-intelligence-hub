'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Info } from 'lucide-react';
import { useWorkspace } from './WorkspaceProvider';
import { HealthScoreRing } from '@/components/visuals/Illustrations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Tabs } from '@/components/ui/Tabs';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Feedback';
import { formatNum, formatPct, pluralize, localizeBusinessCategory } from '@/lib/i18n-helpers';

export function HealthCenterView() {
  const { data, loading, basePath } = useWorkspace();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const t = useTranslations('modules.health');
  const tHealth = useTranslations('common.healthStatuses');
  const [tab, setTab] = useState<'platform' | 'sellers'>('platform');

  if (loading && !data) return <Skeleton className="h-96 w-full" />;
  if (!data) return null;

  const h = data.analytics.platformHealth;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">{t('title')}</h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('subtitle')}</p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-slate-700 dark:border-blue-900/60 dark:bg-[#102044] dark:text-slate-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#155DFC] dark:text-[#16D5F3]" />
        <div>
          <p className="font-medium">{t('telemetryNotice')}</p>
          <p className="mt-0.5 text-slate-500 dark:text-slate-400">{t('scoreExplanation')}</p>
        </div>
      </div>

      <Tabs
        activeId={tab}
        onChange={(id) => setTab(id as 'platform' | 'sellers')}
        items={[
          { id: 'platform', label: t('platformTab') },
          { id: 'sellers', label: t('sellersTab'), count: data.sellers.length },
        ]}
      />

      {tab === 'platform' ? (
        <div className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-4">
              <CardContent className="flex flex-col items-center justify-center p-5 text-center">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {isFr ? 'Score de santé global' : 'Platform Health Score'}
                </p>
                <HealthScoreRing score={h.healthScore} status={h.healthStatus} size={128} />
              </CardContent>
            </Card>

            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-8">
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isFr ? 'Taux de succès / Erreurs' : 'Success / Error Rate'}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                    {formatPct(h.successRate, locale)}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    {isFr
                      ? `Erreurs : ${formatPct(h.errorRate, 'fr')} · Auth : ${formatPct(h.authErrorRate, 'fr')}`
                      : `Errors: ${formatPct(h.errorRate, 'en')} · Auth: ${formatPct(h.authErrorRate, 'en')}`}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isFr ? 'Centiles de latence' : 'Latency Percentiles'}
                  </p>
                  <p className="mt-2 font-mono text-lg font-bold text-[#081A44] dark:text-white">
                    {formatNum(h.p50LatencyMs, locale)} / {formatNum(h.p95LatencyMs, locale)} / {formatNum(h.p99LatencyMs, locale)} ms
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">P50 / P95 / P99</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isFr ? 'Échecs webhooks & alertes' : 'Webhook Failures & Alerts'}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#081A44] dark:text-white">
                    {formatPct(h.webhookFailureRate, locale)}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    {pluralize(
                      data.analytics.kpis.openAlerts,
                      locale,
                      ['open alert', 'open alerts'],
                      ['alerte ouverte', 'alertes ouvertes']
                    )}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{isFr ? 'Facteurs du score de santé' : 'Explainable Score Contributors'}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {[
                { label: t('factors.successWeight'), value: h.factorBreakdown.successScore },
                { label: t('factors.latencyWeight'), value: h.factorBreakdown.latencyScore },
                { label: t('factors.authWeight'), value: h.factorBreakdown.authScore },
                { label: t('factors.webhookWeight'), value: h.factorBreakdown.webhookScore },
              ].map((item, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span>{item.label}</span>
                    <span>{item.value !== null ? `${item.value}/100` : tHealth('insufficient_data')}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-[#102044]">
                    <div
                      className="h-full rounded-full bg-[#155DFC] dark:bg-[#16D5F3]"
                      style={{ width: `${item.value ?? 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-[#1D315C] dark:bg-[#08142E]">
                  <th className="px-4 py-3 font-medium">{isFr ? 'Vendeur' : 'Seller'}</th>
                  <th className="px-3 py-3 font-medium">{isFr ? 'Statut de santé' : 'Health Status'}</th>
                  <th className="px-3 py-3 text-right font-medium">{isFr ? 'Score' : 'Score'}</th>
                  <th className="px-3 py-3 text-right font-medium">{isFr ? 'Succès' : 'Success'}</th>
                  <th className="px-3 py-3 text-right font-medium">{isFr ? 'Erreurs auth.' : 'Auth Errors'}</th>
                  <th className="px-3 py-3 text-right font-medium">{isFr ? 'Latence P95' : 'P95 Latency'}</th>
                  <th className="px-4 py-3 text-right font-medium">{isFr ? 'Requêtes' : 'Requests'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1D315C]">
                {data.sellers.map((s) => (
                  <tr key={s.id} className="hover:bg-blue-50/30 dark:hover:bg-[#102044]/50">
                    <td className="px-4 py-3">
                      <Link
                        href={`${basePath}/sellers/${encodeURIComponent(s.id)}`}
                        className="font-semibold text-[#081A44] hover:text-[#155DFC] dark:text-white dark:hover:text-[#16D5F3]"
                      >
                        {s.name}
                      </Link>
                      <p className="text-[11px] text-slate-400">
                        {localizeBusinessCategory(s.businessCategory, locale)}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <Badge
                        tone={
                          s.health.healthStatus === 'healthy'
                            ? 'emerald'
                            : s.health.healthStatus === 'degraded'
                              ? 'amber'
                              : s.health.healthStatus === 'critical'
                                ? 'rose'
                                : 'neutral'
                        }
                      >
                        {tHealth(s.health.healthStatus)}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 text-right font-semibold">
                      {s.health.healthScore !== null ? `${s.health.healthScore}/100` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {s.requests > 0 ? formatPct(s.health.successRate, locale) : '—'}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {s.requests > 0 ? formatPct(s.health.authErrorRate, locale) : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono">
                      {s.requests > 0 ? `${formatNum(s.health.p95LatencyMs, locale)} ms` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">
                      {formatNum(s.requests, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
