'use client';

import React, { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ShieldAlert, Play, Plus, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  ReferenceLine,
  Tooltip as RechartsTooltip,
} from 'recharts';
import { useWorkspace } from './WorkspaceProvider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Feedback';
import { useToast } from '@/components/providers/ToastProvider';
import type { PolicySimulationResult } from '@/lib/policies/simulator';
import { formatNum, formatPct, localizePolicyStatus } from '@/lib/i18n-helpers';

const SIM_POLICY_TYPES = [
  'rpm',
  'rph',
  'daily_quota',
  'monthly_quota',
  'endpoint_limit',
  'burst_protection',
  'concurrency',
  'export_restriction',
] as const;

export function PoliciesView() {
  const { data, loading, mode, refresh } = useWorkspace();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const t = useTranslations('modules.policies');
  const { notify } = useToast();

  // Simulator state
  const [simType, setSimType] = useState<(typeof SIM_POLICY_TYPES)[number]>('rpm');
  const [simLimit, setSimLimit] = useState('60');
  const [simEndpoint, setSimEndpoint] = useState('/availability');
  const [simSellerId, setSimSellerId] = useState('');
  const [simulating, setSimulating] = useState(false);
  const [simResult, setSimResult] = useState<PolicySimulationResult | null>(null);

  // Create draft modal
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [policyType, setPolicyType] = useState<(typeof SIM_POLICY_TYPES)[number]>('rpm');
  const [limitValue, setLimitValue] = useState('120');
  const [endpointPattern, setEndpointPattern] = useState('/availability');
  const [rollbackPlan, setRollbackPlan] = useState('');
  const [saving, setSaving] = useState(false);

  // Live Visual Threshold Preview computed from real workspace traffic buckets (zero cold start!)
  const livePreview = useMemo(() => {
    const timeline = data?.analytics.requestsOverTime || [];
    const limitNum = Math.max(1, Number(simLimit) || 60);
    const scaleFactor =
      simType === 'rpm' || simType === 'burst_protection' || simType === 'concurrency'
        ? 0.25
        : simType === 'rph' || simType === 'endpoint_limit' || simType === 'export_restriction'
          ? 0.6
          : 1;

    const bars = timeline.slice(-14).map((b) => {
      const observed = Math.max(1, Math.round(b.requests * scaleFactor));
      const allowed = Math.min(observed, limitNum);
      const exceeded = Math.max(0, observed - limitNum);
      return {
        bucket: b.bucket,
        observed,
        allowed,
        exceeded,
      };
    });

    const maxPeak = bars.reduce((m, b) => Math.max(m, b.observed), 10);
    const exceededBuckets = bars.filter((b) => b.exceeded > 0).length;
    return {
      bars,
      maxPeak,
      exceededBuckets,
      sliderMax: Math.max(100, Math.ceil((maxPeak * 1.4) / 10) * 10),
    };
  }, [data?.analytics.requestsOverTime, simLimit, simType]);

  if (loading && !data) return <Skeleton className="h-96 w-full" />;

  const defaultRollback = isFr
    ? 'Revenir à la version précédente si la perturbation estimée dépasse 5 %.'
    : 'Revert to previous policy version if disruption exceeds 5%.';

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSimulating(true);
    try {
      const endpoint = mode === 'demo' ? '/api/demo/policies' : '/api/workspace/policies';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'simulate',
          policyType: simType,
          limitValue: Number(simLimit) || 60,
          endpointPattern: simEndpoint.trim() || null,
          targetSellerId: simSellerId || null,
          windowDays: 30,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setSimResult(json.result);
        await refresh();
        notify({
          title: isFr ? 'Simulation historique terminée' : 'Historical simulation completed',
          variant: 'success',
        });
      } else {
        notify({ title: json.error || (isFr ? 'Échec de la simulation' : 'Simulation failed'), variant: 'error' });
      }
    } finally {
      setSimulating(false);
    }
  };

  const handleCreatePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3) return;
    setSaving(true);
    try {
      const endpoint = mode === 'demo' ? '/api/demo/policies' : '/api/workspace/policies';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          name: name.trim(),
          description: description.trim(),
          policyType,
          limitValue: Number(limitValue) || 120,
          endpointPattern: endpointPattern.trim() || null,
          rollbackPlan: rollbackPlan.trim() || defaultRollback,
        }),
      });
      if (res.ok) {
        setCreateOpen(false);
        setName('');
        setDescription('');
        setRollbackPlan('');
        await refresh();
        notify({
          title: isFr ? 'Brouillon de politique enregistré' : 'Policy draft saved',
          variant: 'success',
        });
      } else {
        const json = await res.json().catch(() => ({}));
        notify({ title: json.error || (isFr ? 'Impossible d’enregistrer la politique' : 'Could not save policy'), variant: 'error' });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (policyId: string) => {
    const res = await fetch('/api/workspace/policies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'approve', policyId }),
    });
    if (res.ok) {
      await refresh();
      notify({
        title: isFr ? 'Version approuvée (évaluateur local)' : 'Policy approved for local evaluator',
        variant: 'success',
      });
    } else {
      const json = await res.json().catch(() => ({}));
      notify({
        title: json.error || (isFr ? 'Rôle Administrateur requis pour approuver' : 'Approval requires Organization Admin role'),
        variant: 'error',
      });
    }
  };

  const limitNum = Math.max(1, Number(simLimit) || 60);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">{t('title')}</h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('subtitle')}</p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          {t('createPolicy')}
        </Button>
      </div>

      {/* Enforcement Safety Banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <p>{t('safetyBanner')}</p>
      </div>

      {/* Historical Policy Simulator + Interactive Visual Threshold Playground */}
      <Card>
        <CardHeader>
          <CardTitle>{t('runSimulation')}</CardTitle>
          <CardDescription>
            {isFr
              ? 'Déplacez le curseur ci-dessous pour visualiser immédiatement la ligne de coupure, puis lancez la simulation exacte sur tout l’historique.'
              : 'Move the threshold slider below to preview the cutoff line against observed traffic, then run the exact historical simulation.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <form onSubmit={handleSimulate} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Select
                label={isFr ? 'Type de politique' : 'Policy Type'}
                value={simType}
                onChange={(e) => setSimType(e.target.value as (typeof SIM_POLICY_TYPES)[number])}
              >
                {SIM_POLICY_TYPES.map((pt) => (
                  <option key={pt} value={pt}>{t(`types.${pt}`)}</option>
                ))}
              </Select>
              <Input
                label={isFr ? 'Seuil limite' : 'Proposed Limit'}
                type="number"
                min={1}
                value={simLimit}
                onChange={(e) => setSimLimit(e.target.value)}
              />
              <Input
                label={isFr ? 'Filtre endpoint (optionnel)' : 'Endpoint Filter (optional)'}
                value={simEndpoint}
                onChange={(e) => setSimEndpoint(e.target.value)}
                placeholder="/availability"
              />
              <Select
                label={isFr ? 'Vendeur ciblé' : 'Target Seller'}
                value={simSellerId}
                onChange={(e) => setSimSellerId(e.target.value)}
              >
                <option value="">{isFr ? 'Tous les vendeurs' : 'All Sellers'}</option>
                {(data?.sellers || []).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            </div>

            {/* Interactive Visual Threshold Playground */}
            {livePreview.bars.length > 0 ? (
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-[#1D315C] dark:bg-[#08142E]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#081A44] dark:text-white">
                    <SlidersHorizontal className="h-4 w-4 text-[#155DFC] dark:text-[#16D5F3]" />
                    <span>
                      {isFr ? 'Aperçu interactif du seuil :' : 'Interactive Threshold Preview:'}{' '}
                      <strong className="text-[#155DFC] dark:text-[#16D5F3]">{formatNum(limitNum, locale)}</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: isFr ? 'Strict' : 'Strict', val: Math.max(10, Math.round(livePreview.maxPeak * 0.45)) },
                      { label: isFr ? 'Équilibré' : 'Balanced', val: Math.max(20, Math.round(livePreview.maxPeak * 0.75)) },
                      { label: isFr ? 'Souple' : 'Generous', val: Math.max(40, Math.round(livePreview.maxPeak * 1.15)) },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setSimLimit(String(preset.val))}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:border-[#155DFC] hover:text-[#155DFC] dark:border-[#1D315C] dark:bg-[#0B1733] dark:text-slate-300 cursor-pointer"
                      >
                        {preset.label} ({formatNum(preset.val, locale)})
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <input
                    type="range"
                    aria-label={isFr ? 'Ajuster le seuil limite' : 'Adjust proposed threshold'}
                    min={5}
                    max={livePreview.sliderMax}
                    value={Math.min(livePreview.sliderMax, limitNum)}
                    onChange={(e) => setSimLimit(e.target.value)}
                    className="h-2 w-full accent-[#155DFC] cursor-pointer"
                  />
                </div>

                <div className="mt-3 h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={livePreview.bars} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                      <XAxis dataKey="bucket" tick={{ fontSize: 10 }} stroke="#64748B" />
                      <YAxis tick={{ fontSize: 10 }} stroke="#64748B" width={40} />
                      <RechartsTooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <ReferenceLine
                        y={limitNum}
                        stroke="#E11D48"
                        strokeWidth={2}
                        strokeDasharray="5 4"
                      />
                      <Bar
                        dataKey="allowed"
                        stackId="preview"
                        fill="#155DFC"
                        name={isFr ? 'Sous le seuil' : 'Within Limit'}
                      />
                      <Bar
                        dataKey="exceeded"
                        stackId="preview"
                        fill="#F59E0B"
                        radius={[4, 4, 0, 0]}
                        name={isFr ? 'Au-dessus du seuil' : 'Above Limit'}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                  {livePreview.exceededBuckets === 0
                    ? isFr
                      ? 'Aperçu visuel : aucun créneau récent ne dépasse ce seuil (risque de blocage très faible).'
                      : 'Visual preview: no recent intervals exceed this limit (very low disruption risk).'
                    : isFr
                      ? `Aperçu visuel : ${livePreview.exceededBuckets} créneau(x) récent(s) dépassent la ligne rouge. Lancez la simulation pour le calcul historique exact.`
                      : `Visual preview: ${livePreview.exceededBuckets} recent interval(s) exceed the red line. Run the simulation for exact historical totals.`}
                </p>
              </div>
            ) : null}

            <div className="flex justify-end">
              <Button type="submit" variant="primary" loading={simulating}>
                <Play className="h-4 w-4" />
                {t('simulateButton')}
              </Button>
            </div>
          </form>

          {simResult ? (
            <div className="space-y-5 border-t border-slate-200 pt-5 dark:border-[#1D315C]">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-xl border border-slate-200 p-3.5 dark:border-[#1D315C]">
                  <p className="text-[11px] text-slate-500">{t('results.evaluated')}</p>
                  <p className="mt-1 text-xl font-bold">{formatNum(simResult.totalEvaluatedRequests, locale)}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3.5 dark:border-[#1D315C]">
                  <p className="text-[11px] text-slate-500">{t('results.exceeded')}</p>
                  <p className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-400">
                    {formatNum(simResult.exceededRequests, locale)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3.5 dark:border-[#1D315C]">
                  <p className="text-[11px] text-slate-500">{t('results.consumers')}</p>
                  <p className="mt-1 text-xl font-bold">{formatNum(simResult.affectedConsumersCount, locale)}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3.5 dark:border-[#1D315C]">
                  <p className="text-[11px] text-slate-500">{t('results.sellers')}</p>
                  <p className="mt-1 text-xl font-bold">{formatNum(simResult.affectedSellersCount, locale)}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3.5 dark:border-[#1D315C]">
                  <p className="text-[11px] text-slate-500">{t('results.disruption')}</p>
                  <p className="mt-1 text-xl font-bold text-rose-600 dark:text-rose-400">
                    {formatPct(simResult.disruptionPct, locale)}
                  </p>
                </div>
              </div>

              {simResult.timelineComparison.length > 0 ? (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={simResult.timelineComparison}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                      <XAxis dataKey="bucket" tick={{ fontSize: 10 }} stroke="#64748B" />
                      <YAxis tick={{ fontSize: 11 }} stroke="#64748B" />
                      <RechartsTooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="allowed" stackId="a" fill="#155DFC" name={isFr ? 'Autorisées' : 'Allowed'} />
                      <Bar dataKey="exceeded" stackId="a" fill="#F59E0B" name={isFr ? 'En dépassement' : 'Exceeded'} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : null}

              <div className="space-y-1.5 rounded-xl bg-slate-50 p-4 text-xs dark:bg-[#08142E]">
                {(isFr ? simResult.recommendationsFr : simResult.recommendationsEn).map((r, i) => (
                  <p key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#155DFC] dark:text-[#16D5F3]" />
                    {r}
                  </p>
                ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Saved Policies & Versions — 100% Localized */}
      <Card>
        <CardHeader>
          <CardTitle>{isFr ? 'Politiques configurées et versions' : 'Configured Policies & Versions'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {(data?.policies || []).map((pol) => {
            const displayName = isFr && pol.nameFr ? pol.nameFr : pol.name;
            const displayRollback = isFr && pol.rollbackPlanFr ? pol.rollbackPlanFr : pol.rollbackPlan;
            return (
              <div
                key={pol.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-[#1D315C]"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#081A44] dark:text-white">{displayName}</p>
                    <Badge tone="blue">v{pol.versionNumber}</Badge>
                    <Badge tone={pol.status === 'active_local_evaluator' ? 'emerald' : 'amber'}>
                      {localizePolicyStatus(pol.status, locale)}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {t(`types.${pol.policyType}` as Parameters<typeof t>[0])} ·{' '}
                    {isFr ? 'Limite :' : 'Limit:'} <strong>{formatNum(pol.limitValue, locale)}</strong>
                    {pol.endpointPattern
                      ? ` · ${isFr ? 'Motif :' : 'Pattern:'} ${pol.endpointPattern}`
                      : ''}
                  </p>
                  {displayRollback ? (
                    <p className="text-[11px] text-slate-500">
                      {isFr ? 'Plan de retour arrière :' : 'Rollback plan:'} {displayRollback}
                    </p>
                  ) : null}
                </div>

                {mode === 'authenticated' && pol.status !== 'active_local_evaluator' ? (
                  <Button variant="outline" size="xs" onClick={() => handleApprove(pol.id)}>
                    {t('approveVersion')}
                  </Button>
                ) : null}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Create Draft Modal — 100% Localized */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t('createPolicy')}
        description={t('approvalRequired')}
      >
        <form onSubmit={handleCreatePolicy} className="space-y-4">
          <Input
            label={isFr ? 'Nom de la politique' : 'Policy Name'}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isFr ? 'Protection endpoint disponibilités' : 'Availability Endpoint Guard'}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label={isFr ? 'Type de règle' : 'Policy Type'}
              value={policyType}
              onChange={(e) => setPolicyType(e.target.value as (typeof SIM_POLICY_TYPES)[number])}
            >
              {SIM_POLICY_TYPES.map((pt) => (
                <option key={pt} value={pt}>{t(`types.${pt}`)}</option>
              ))}
            </Select>
            <Input
              label={isFr ? 'Limite' : 'Limit Value'}
              type="number"
              min={1}
              value={limitValue}
              onChange={(e) => setLimitValue(e.target.value)}
              required
            />
          </div>
          <Input
            label={isFr ? "Motif d'endpoint" : 'Endpoint Pattern'}
            value={endpointPattern}
            onChange={(e) => setEndpointPattern(e.target.value)}
            placeholder="/v2/availability"
          />
          <Textarea
            label={isFr ? 'Description et plan de retour arrière' : 'Rollback Plan'}
            value={rollbackPlan}
            onChange={(e) => setRollbackPlan(e.target.value)}
            placeholder={defaultRollback}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              {isFr ? 'Annuler' : 'Cancel'}
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {isFr ? 'Enregistrer le brouillon' : 'Save Draft'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
