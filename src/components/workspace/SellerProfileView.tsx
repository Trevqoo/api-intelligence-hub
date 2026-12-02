'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import {
  ArrowLeft,
  Download,
  ShieldAlert,
  CheckCircle2,
  Info,
  Pencil,
  ChevronDown,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  Tooltip as RechartsTooltip,
} from 'recharts';
import { useWorkspace } from './WorkspaceProvider';
import { HealthScoreRing } from '@/components/visuals/Illustrations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, sellerStatusTone, severityTone } from '@/components/ui/Badge';
import { Textarea } from '@/components/ui/Input';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';
import { useToast } from '@/components/providers/ToastProvider';
import { cn, formatDateTime } from '@/lib/utils';
import {
  formatNum,
  formatPct,
  localizeAlertStatus,
  localizeBusinessCategory,
  localizeClientType,
  localizePolicyStatus,
  localizeSeverity,
} from '@/lib/i18n-helpers';

export function SellerProfileView({ sellerId }: { sellerId: string }) {
  const { data, loading, basePath, mode, refresh } = useWorkspace();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const t = useTranslations('modules.sellers');
  const tHealthFactors = useTranslations('modules.health.factors');
  const tPolicyTypes = useTranslations('modules.policies.types');
  const tStatuses = useTranslations('common.sellerStatuses');
  const tCat = useTranslations('common.categories');
  const { notify } = useToast();

  const [activeTab, setActiveTab] = useState('overview');
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  useEffect(() => {
    if (!moreOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    window.addEventListener('mousedown', onClickOutside);
    return () => window.removeEventListener('mousedown', onClickOutside);
  }, [moreOpen]);

  if (loading && !data) return <Skeleton className="h-96 w-full" />;
  const seller = data?.sellers.find((s) => s.id === sellerId || s.externalSellerId === sellerId);

  if (!seller || !data) {
    return (
      <EmptyState
        title={isFr ? 'Vendeur introuvable' : 'Seller not found'}
        description={
          isFr
            ? "Ce vendeur n'existe pas dans votre organisation active."
            : 'This seller does not exist in your active workspace.'
        }
        action={
          <Link href={`${basePath}/sellers`}>
            <Button variant="outline">{isFr ? 'Retour aux vendeurs' : 'Back to Sellers'}</Button>
          </Link>
        }
      />
    );
  }

  const sellerEvents = data.eventsSample.filter((e) => e.sellerId === seller.id);
  const sellerAlerts = data.alerts.filter((a) => a.sellerId === seller.id);
  const sellerNotes = data.notes.filter((n) => n.entityType === 'seller' && n.entityId === seller.id);
  const sellerPolicies = data.policies.filter((p) => !p.targetSellerId || p.targetSellerId === seller.id);

  const catCounts = new Map<string, number>();
  for (const ev of sellerEvents) {
    catCounts.set(ev.operationCategory, (catCounts.get(ev.operationCategory) || 0) + 1);
  }
  const featureData = Array.from(catCounts.entries())
    .map(([category, count]) => ({
      category,
      label: tCat(category as Parameters<typeof tCat>[0]),
      count,
    }))
    .sort((a, b) => b.count - a.count);

  const topFeature = featureData[0];

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (noteText.trim().length < 2) return;
    setSavingNote(true);
    try {
      const endpoint = mode === 'demo' ? '/api/demo/notes' : '/api/workspace/notes';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entityType: 'seller', entityId: seller.id, content: noteText.trim() }),
      });
      if (res.ok) {
        setNoteText('');
        await refresh();
        notify({ title: isFr ? 'Note enregistrée' : 'Internal note saved', variant: 'success' });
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
      notify({ title: isFr ? 'Note mise à jour' : 'Note updated', variant: 'success' });
    }
  };

  const downloadSellerReport = () => {
    const md = [
      `# ${isFr ? "Rapport d'intelligence API Vendeur" : 'Seller API Intelligence Report'} — ${seller.name} (${seller.externalSellerId})`,
      `${isFr ? 'Généré le' : 'Generated'}: ${new Date().toISOString()}`,
      `${isFr ? 'Statut' : 'Status'}: ${tStatuses(seller.status as Parameters<typeof tStatuses>[0])} | ${isFr ? 'Secteur' : 'Category'}: ${localizeBusinessCategory(seller.businessCategory, locale)} | ${isFr ? 'Région' : 'Region'}: ${seller.region}`,
      `${isFr ? 'Requêtes' : 'Requests'}: ${seller.requests} | ${isFr ? 'Succès' : 'Success Rate'}: ${seller.successRate}% | P95: ${seller.health.p95LatencyMs} ms`,
      `${isFr ? 'Quota quotidien' : 'Daily Quota Usage'}: ${seller.quotaUsagePct}% (${seller.dailyQuota}/${isFr ? 'jour' : 'day'})`,
      `${isFr ? 'Score de santé' : 'Health Score'}: ${seller.health.healthScore ?? (isFr ? 'Données insuffisantes' : 'Insufficient Data')}`,
      `${isFr ? 'Alertes ouvertes' : 'Open Alerts'}: ${seller.openAlerts}`,
      '',
      `## ${isFr ? 'Alertes actives' : 'Active Alerts'}`,
      ...(sellerAlerts.length
        ? sellerAlerts.map((a) => `- [${localizeSeverity(a.severity, locale)}] ${isFr ? a.titleFr : a.titleEn}: ${isFr ? a.summaryFr : a.summaryEn}`)
        : [isFr ? '- Aucune' : '- None']),
      '',
      `## ${isFr ? 'Notes internes' : 'Internal Notes'}`,
      ...(sellerNotes.length
        ? sellerNotes.map((n) => `- (${isFr && n.authorNameFr ? n.authorNameFr : n.authorName}): ${isFr && n.contentFr ? n.contentFr : n.content}`)
        : [isFr ? '- Aucune' : '- None']),
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seller-report-${seller.externalSellerId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // 6 Primary Visible Tabs + 4 Secondary Tabs inside clean "More / Plus ▾" dropdown (zero horizontal scroll!)
  const primaryTabs = [
    { id: 'overview', label: t('tabs.overview') },
    { id: 'activity', label: t('tabs.activity'), count: sellerEvents.length },
    { id: 'health', label: t('tabs.health') },
    { id: 'alerts', label: t('tabs.alerts'), count: sellerAlerts.length },
    { id: 'notes', label: t('tabs.notes'), count: sellerNotes.length },
    { id: 'policies', label: t('tabs.policies') },
  ];

  const secondaryTabs = [
    { id: 'features', label: t('tabs.features') },
    { id: 'connections', label: t('tabs.connections'), count: seller.consumerNames.length },
    { id: 'investigations', label: t('tabs.investigations') },
    { id: 'reports', label: t('tabs.reports') },
  ];

  const activeSecondary = secondaryTabs.find((tab) => tab.id === activeTab);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href={`${basePath}/sellers`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#155DFC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isFr ? 'Retour au répertoire vendeurs' : 'Back to Seller Directory'}
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-[#081A44] dark:text-white">{seller.name}</h1>
            <Badge tone={sellerStatusTone(seller.status)} dot>
              {tStatuses(seller.status as Parameters<typeof tStatuses>[0])}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono">{seller.externalSellerId}</span>
            {' · '}
            {localizeBusinessCategory(seller.businessCategory, locale)}
            {' · '}
            {seller.region}
            {' · API '}
            {seller.apiVersion}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={downloadSellerReport}>
          <Download className="h-3.5 w-3.5" />
          {isFr ? 'Exporter le rapport vendeur' : 'Export Seller Report'}
        </Button>
      </div>

      {/* Non-Scrolling Clean Tab Bar: 6 Primary Tabs + "More / Plus ▾" Dropdown */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-3 dark:border-[#1D315C]" role="tablist">
        {primaryTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(tab.id);
                setMoreOpen(false);
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                active
                  ? 'bg-[#155DFC] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#081A44] dark:text-slate-300 dark:hover:bg-[#102044] dark:hover:text-white'
              )}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' ? (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200/80 text-slate-600 dark:bg-[#102044] dark:text-slate-300'
                  )}
                >
                  {formatNum(tab.count, locale)}
                </span>
              ) : null}
            </button>
          );
        })}

        <div className="relative" ref={moreRef}>
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              activeSecondary
                ? 'bg-[#155DFC] text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-[#155DFC] hover:text-[#081A44] dark:border-[#1D315C] dark:bg-[#0B1733] dark:text-slate-300 dark:hover:text-white'
            )}
          >
            <span>{activeSecondary ? activeSecondary.label : isFr ? 'Plus' : 'More'}</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          {moreOpen ? (
            <div className="absolute left-0 z-30 mt-1.5 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-[#1D315C] dark:bg-[#0B1733]">
              {secondaryTabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setMoreOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer',
                      active
                        ? 'bg-blue-50 text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#081A44] dark:text-slate-300 dark:hover:bg-[#102044] dark:hover:text-white'
                    )}
                  >
                    <span>{tab.label}</span>
                    {typeof tab.count === 'number' ? (
                      <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-[#08142E] dark:text-slate-300">
                        {formatNum(tab.count, locale)}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>

      {/* Tab 1: Overview & Plain-Language Business Interpretation */}
      {activeTab === 'overview' ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isFr ? 'Requêtes observées' : 'Observed Requests'}
                </p>
                <p className="mt-1 text-2xl font-bold text-[#081A44] dark:text-white">
                  {formatNum(seller.requests, locale)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isFr ? 'Taux de succès' : 'Success Rate'}
                </p>
                <p className="mt-1 text-2xl font-bold text-[#081A44] dark:text-white">
                  {seller.requests > 0 ? formatPct(seller.successRate, locale) : '—'}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isFr ? 'Utilisation du quota' : 'Daily Quota Usage'}
                </p>
                <p className="mt-1 text-2xl font-bold text-[#081A44] dark:text-white">
                  {seller.dailyQuota > 0 ? formatPct(seller.quotaUsagePct, locale, 0) : '—'}
                </p>
                {seller.dailyQuota > 0 ? (
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#102044]">
                    <div
                      className={`h-full rounded-full ${
                        seller.quotaUsagePct >= 85
                          ? 'bg-rose-500'
                          : seller.quotaUsagePct >= 60
                            ? 'bg-amber-500'
                            : 'bg-[#155DFC]'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(4, seller.quotaUsagePct))}%` }}
                    />
                  </div>
                ) : null}
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center justify-between gap-2 p-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isFr ? 'Score de santé' : 'Health Score'}
                  </p>
                  <p className="mt-1 text-xl font-bold text-[#081A44] dark:text-white">
                    {seller.health.healthScore !== null
                      ? `${seller.health.healthScore}/100`
                      : isFr
                        ? 'Insuffisant'
                        : 'Insufficient'}
                  </p>
                </div>
                <HealthScoreRing
                  score={seller.health.healthScore}
                  status={seller.health.healthStatus}
                  size={68}
                  showCaption={false}
                />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{t('interpretation.title')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {!seller.telemetryAvailable ? (
                <p className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs dark:border-indigo-900 dark:bg-indigo-950/30">
                  {isFr
                    ? "La télémétrie API n'est pas disponible pour ce vendeur. Son statut est explicitement défini sur « Activité inconnue » afin d'éviter toute supposition erronée d'inactivité."
                    : 'API telemetry is currently unavailable for this seller. Its status is explicitly marked "Unknown Activity" rather than assuming inactivity.'}
                </p>
              ) : (
                <>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#1D315C] dark:bg-[#08142E]">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#155DFC] dark:text-[#16D5F3]">
                      {t('interpretation.observed')}
                    </p>
                    <p className="mt-1 text-sm">
                      {sellerAlerts[0]
                        ? isFr
                          ? sellerAlerts[0].summaryFr
                          : sellerAlerts[0].summaryEn
                        : isFr
                          ? `${seller.name} a généré ${formatNum(seller.requests, 'fr')} requêtes API avec un taux de succès de ${formatPct(seller.successRate, 'fr')}, principalement sur ${topFeature?.label || 'les endpoints standard'}.`
                          : `${seller.name} recorded ${formatNum(seller.requests, 'en')} API requests with a ${formatPct(seller.successRate, 'en')} success rate, primarily focused on ${topFeature?.label || 'standard endpoints'}.`}
                    </p>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 p-4 dark:border-[#1D315C]">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {t('interpretation.explanations')}
                      </p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
                        {(sellerAlerts[0]
                          ? isFr
                            ? sellerAlerts[0].explanationsFr
                            : sellerAlerts[0].explanationsEn
                          : isFr
                            ? [
                                'Activité normale de synchronisation de réservations et disponibilités',
                                'Intégration partenaire fonctionnant dans les seuils attendus',
                              ]
                            : [
                                'Normal booking and availability synchronization traffic',
                                'Partner integration operating within expected parameters',
                              ]
                        ).map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-4 dark:border-[#1D315C]">
                      <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        {t('interpretation.nextSteps')}
                      </p>
                      <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                        {(sellerAlerts[0]
                          ? isFr
                            ? sellerAlerts[0].recommendationsFr
                            : sellerAlerts[0].recommendationsEn
                          : isFr
                            ? ['Continuer le suivi passif des quotas et latences P95']
                            : ['Continue routine monitoring of daily quota and P95 latency']
                        ).map((rec, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </>
              )}
              <p className="flex items-start gap-2 rounded-lg bg-slate-100 p-3 text-xs text-slate-500 dark:bg-[#08142E] dark:text-slate-400">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                {t('interpretation.disclaimer')}
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Tab 2: API Activity */}
      {activeTab === 'activity' ? (
        <Card>
          <CardHeader><CardTitle>{t('tabs.activity')}</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            {sellerEvents.length === 0 ? (
              <EmptyState
                title={isFr ? 'Aucun événement récent' : 'No recent events'}
                description={
                  isFr
                    ? 'Aucun appel API enregistré pour ce vendeur sur la période.'
                    : 'No API calls recorded for this seller in this window.'
                }
              />
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-[#1D315C]">
                    <th className="py-2 pr-3 font-medium">{isFr ? 'Horodatage' : 'Timestamp'}</th>
                    <th className="py-2 px-2 font-medium">Endpoint</th>
                    <th className="py-2 px-2 font-medium">{isFr ? 'Consommateur API' : 'API Consumer'}</th>
                    <th className="py-2 px-2 font-medium">{isFr ? 'Statut' : 'Status'}</th>
                    <th className="py-2 pl-2 text-right font-medium">{isFr ? 'Latence' : 'Latency'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1D315C]">
                  {sellerEvents.slice(0, 40).map((ev) => (
                    <tr key={ev.id}>
                      <td className="py-2 pr-3 font-mono text-[11px] text-slate-500">
                        {formatDateTime(ev.occurredAt, locale)}
                      </td>
                      <td className="py-2 px-2 font-mono text-[11px]">
                        {ev.httpMethod} {ev.endpointTemplate}
                      </td>
                      <td className="py-2 px-2">{ev.consumerName || ev.apiConsumerId || '—'}</td>
                      <td className="py-2 px-2">
                        <Badge tone={ev.httpStatus >= 500 ? 'rose' : ev.httpStatus >= 400 ? 'amber' : 'emerald'}>
                          {ev.httpStatus}
                        </Badge>
                      </td>
                      <td className="py-2 pl-2 text-right font-mono">
                        {formatNum(ev.responseDurationMs, locale)} ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Tab 3: Feature Usage */}
      {activeTab === 'features' ? (
        <Card>
          <CardHeader><CardTitle>{t('tabs.features')}</CardTitle></CardHeader>
          <CardContent className="h-72">
            {featureData.length === 0 ? (
              <EmptyState title={isFr ? "Aucune donnée d'usage" : 'No feature usage yet'} description="—" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={featureData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#64748B" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#64748B" />
                  <RechartsTooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="count"
                    fill="#155DFC"
                    radius={[6, 6, 0, 0]}
                    name={isFr ? 'Requêtes' : 'Requests'}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Tab 4: API Connections */}
      {activeTab === 'connections' ? (
        <Card>
          <CardHeader><CardTitle>{t('tabs.connections')}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-slate-500">
              {isFr
                ? 'Séparation explicite entre les clients API qui exécutent les requêtes et ce vendeur dont les ressources sont accédées.'
                : 'Explicit attribution distinguishing API clients executing requests from this seller whose resources are accessed.'}
            </p>
            {seller.consumerNames.length === 0 ? (
              <EmptyState title={isFr ? 'Aucune connexion API' : 'No connected API consumers'} description="—" />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {seller.consumerNames.map((name, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 p-4 dark:border-[#1D315C]">
                    <p className="text-sm font-semibold text-[#081A44] dark:text-white">{name}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      API {seller.apiVersion} · {localizeClientType(seller.apiClientType, locale)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Tab 5: Health Analytics — 100% Localized with Animated Health Ring */}
      {activeTab === 'health' ? (
        <Card>
          <CardHeader><CardTitle>{t('tabs.health')}</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-col items-center gap-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row dark:border-[#1D315C] dark:bg-[#08142E]">
              <HealthScoreRing
                score={seller.health.healthScore}
                status={seller.health.healthStatus}
                size={112}
              />
              <div className="grid w-full flex-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-[#1D315C] dark:bg-[#0B1733]">
                  <p className="text-[11px] text-slate-500">{isFr ? 'Latences P50 / P95 / P99' : 'P50 / P95 / P99 Latency'}</p>
                  <p className="mt-1 font-mono text-sm font-bold text-[#081A44] dark:text-white">
                    {formatNum(seller.health.p50LatencyMs, locale)} / {formatNum(seller.health.p95LatencyMs, locale)} / {formatNum(seller.health.p99LatencyMs, locale)} ms
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-[#1D315C] dark:bg-[#0B1733]">
                  <p className="text-[11px] text-slate-500">{isFr ? "Erreurs d'authentification" : 'Auth Error Rate'}</p>
                  <p className="mt-1 text-xl font-bold text-[#081A44] dark:text-white">
                    {formatPct(seller.health.authErrorRate, locale)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-[#1D315C] dark:bg-[#0B1733]">
                  <p className="text-[11px] text-slate-500">{isFr ? 'Échecs webhooks' : 'Webhook Failures'}</p>
                  <p className="mt-1 text-xl font-bold text-[#081A44] dark:text-white">
                    {formatPct(seller.health.webhookFailureRate, locale)}
                  </p>
                </div>
              </div>
            </div>

            {seller.health.healthScore !== null ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { label: tHealthFactors('successWeight'), score: seller.health.factorBreakdown.successScore },
                  { label: tHealthFactors('latencyWeight'), score: seller.health.factorBreakdown.latencyScore },
                  { label: tHealthFactors('authWeight'), score: seller.health.factorBreakdown.authScore },
                  { label: tHealthFactors('webhookWeight'), score: seller.health.factorBreakdown.webhookScore },
                ].map((f, i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-600 dark:text-slate-300">{f.label}</span>
                      <span className="font-semibold text-[#081A44] dark:text-white">{f.score}/100</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-[#102044]">
                      <div
                        className="h-full rounded-full bg-[#155DFC] dark:bg-[#16D5F3]"
                        style={{ width: `${f.score || 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                {isFr
                  ? `Moins de ${seller.health.factorBreakdown.minimumRequiredRequests} requêtes observées — statut « Données insuffisantes » affiché.`
                  : `Fewer than ${seller.health.factorBreakdown.minimumRequiredRequests} requests observed — displaying "Insufficient Data".`}
              </p>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Tab 6 & 7: Alerts / Investigations */}
      {activeTab === 'alerts' || activeTab === 'investigations' ? (
        <Card>
          <CardHeader>
            <CardTitle>{activeTab === 'alerts' ? t('tabs.alerts') : t('tabs.investigations')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {sellerAlerts.length === 0 ? (
              <EmptyState title={isFr ? 'Aucune alerte associée' : 'No alerts for this seller'} description="—" />
            ) : (
              sellerAlerts.map((a) => (
                <Link
                  key={a.id}
                  href={`${basePath}/alerts?selected=${encodeURIComponent(a.id)}`}
                  className="block rounded-xl border border-slate-200 p-4 hover:border-[#155DFC] dark:border-[#1D315C]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge tone={severityTone(a.severity)} dot>
                        {localizeSeverity(a.severity, locale)}
                      </Badge>
                      <Badge tone="neutral">{localizeAlertStatus(a.status, locale)}</Badge>
                    </div>
                    <span className="text-xs text-slate-400">{formatDateTime(a.createdAt, locale)}</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold">{isFr ? a.titleFr : a.titleEn}</p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {isFr ? a.summaryFr : a.summaryEn}
                  </p>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Tab 8: Internal Notes */}
      {activeTab === 'notes' ? (
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>{t('tabs.notes')}</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleAddNote} className="space-y-3">
                <Textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder={
                    isFr
                      ? 'Ajouter une note interne sur ce vendeur...'
                      : 'Add an internal investigation or partner outreach note...'
                  }
                />
                <Button type="submit" variant="primary" size="sm" loading={savingNote}>
                  {isFr ? 'Enregistrer la note' : 'Save Note'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-3">
            {sellerNotes.map((note) => {
              const displayContent = isFr && note.contentFr ? note.contentFr : note.content;
              const displayAuthor = isFr && note.authorNameFr ? note.authorNameFr : note.authorName;
              return (
                <Card key={note.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#081A44] dark:text-white">{displayAuthor}</span>
                      <div className="flex items-center gap-2">
                        <span>
                          {formatDateTime(note.createdAt, locale)}
                          {note.isEdited ? (isFr ? ' (modifiée)' : ' (edited)') : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(note.id);
                            setEditText(displayContent);
                          }}
                          className="rounded p-1 hover:bg-slate-100 dark:hover:bg-[#102044] cursor-pointer"
                          aria-label={isFr ? 'Modifier la note' : 'Edit note'}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {editingNoteId === note.id ? (
                      <div className="mt-2 space-y-2">
                        <Textarea value={editText} onChange={(e) => setEditText(e.target.value)} />
                        <div className="flex gap-2">
                          <Button size="xs" onClick={() => handleEditNote(note.id)}>
                            {isFr ? 'Enregistrer' : 'Save'}
                          </Button>
                          <Button size="xs" variant="outline" onClick={() => setEditingNoteId(null)}>
                            {isFr ? 'Annuler' : 'Cancel'}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">{displayContent}</p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Tab 9: Policies & Quotas */}
      {activeTab === 'policies' ? (
        <Card>
          <CardHeader><CardTitle>{t('tabs.policies')}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-slate-200 p-4 dark:border-[#1D315C]">
              <p className="text-xs font-semibold">{isFr ? 'Quota quotidien configuré' : 'Configured Daily Quota'}</p>
              <p className="mt-1 text-lg font-bold text-[#081A44] dark:text-white">
                {formatNum(seller.dailyQuota, locale)} {isFr ? 'req/jour' : 'req/day'} (
                {formatPct(seller.quotaUsagePct, locale, 0)} {isFr ? 'utilisé' : 'used'})
              </p>
            </div>
            <div className="space-y-2">
              {sellerPolicies.map((pol) => (
                <div
                  key={pol.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-[#1D315C]"
                >
                  <div>
                    <p className="font-semibold text-[#081A44] dark:text-white">
                      {isFr && pol.nameFr ? pol.nameFr : pol.name}
                    </p>
                    <p className="text-slate-500">
                      {tPolicyTypes(pol.policyType as Parameters<typeof tPolicyTypes>[0])} ·{' '}
                      {isFr ? 'limite' : 'limit'} {formatNum(pol.limitValue, locale)} · v{pol.versionNumber}
                    </p>
                  </div>
                  <Badge tone="blue">{localizePolicyStatus(pol.status, locale)}</Badge>
                </div>
              ))}
            </div>
            <Link href={`${basePath}/policies`}>
              <Button variant="outline" size="sm">
                <ShieldAlert className="h-3.5 w-3.5" />
                {isFr ? 'Ouvrir le simulateur de politiques' : 'Open Policy Simulator'}
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : null}

      {/* Tab 10: Reports */}
      {activeTab === 'reports' ? (
        <Card>
          <CardHeader><CardTitle>{t('tabs.reports')}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {isFr
                ? 'Téléchargez un rapport Markdown structuré contenant les métriques vérifiées, le score de santé, les alertes et les notes internes de ce vendeur.'
                : 'Download a structured Markdown report containing verified metrics, health breakdown, alerts, and internal notes for this seller.'}
            </p>
            <Button variant="primary" size="sm" onClick={downloadSellerReport}>
              <Download className="h-4 w-4" />
              {isFr ? 'Télécharger le rapport Markdown' : 'Download Markdown Report'}
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
