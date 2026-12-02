import type { EventMetricRow } from '@/lib/analytics/engine';

export interface PolicySimulationInput {
  policyType:
    | 'rpm'
    | 'rph'
    | 'daily_quota'
    | 'monthly_quota'
    | 'endpoint_limit'
    | 'burst_protection'
    | 'concurrency'
    | 'export_restriction';
  limitValue: number;
  endpointPattern?: string | null;
  targetSellerId?: string | null;
  targetConsumerId?: string | null;
}

export interface PolicySimulationResult {
  totalEvaluatedRequests: number;
  exceededRequests: number;
  affectedConsumersCount: number;
  affectedSellersCount: number;
  disruptionPct: number;
  peakObservedInWindow: number;
  topAffectedConsumers: Array<{ id: string; name: string; evaluated: number; exceeded: number; disruptionPct: number }>;
  topAffectedEndpoints: Array<{ endpoint: string; evaluated: number; exceeded: number }>;
  timelineComparison: Array<{ bucket: string; total: number; allowed: number; exceeded: number }>;
  recommendationsEn: string[];
  recommendationsFr: string[];
}

export function simulatePolicyOnEvents(
  events: EventMetricRow[],
  input: PolicySimulationInput
): PolicySimulationResult {
  const limit = Math.max(1, Math.round(input.limitValue));
  const pattern = input.endpointPattern?.trim().toLowerCase() || '';

  const filtered = events.filter((ev) => {
    if (input.targetSellerId && ev.sellerId !== input.targetSellerId) return false;
    if (input.targetConsumerId && ev.apiConsumerId !== input.targetConsumerId) return false;
    if (pattern && !ev.endpointTemplate.toLowerCase().includes(pattern)) return false;
    if (input.policyType === 'export_restriction' && ev.operationCategory !== 'data_export' && ev.responseSizeBytes < 20000) {
      return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    return {
      totalEvaluatedRequests: 0,
      exceededRequests: 0,
      affectedConsumersCount: 0,
      affectedSellersCount: 0,
      disruptionPct: 0,
      peakObservedInWindow: 0,
      topAffectedConsumers: [],
      topAffectedEndpoints: [],
      timelineComparison: [],
      recommendationsEn: ['No historical events matched the selected policy scope and filters.'],
      recommendationsFr: ['Aucun événement historique ne correspond au périmètre et aux filtres sélectionnés.'],
    };
  }

  // Bucket size in milliseconds by policy type
  let windowMs = 60_000; // rpm / burst / endpoint_limit default = 1 minute
  if (input.policyType === 'rph') windowMs = 60 * 60_000;
  else if (input.policyType === 'daily_quota') windowMs = 24 * 60 * 60_000;
  else if (input.policyType === 'monthly_quota') windowMs = 30 * 24 * 60 * 60_000;
  else if (input.policyType === 'concurrency') windowMs = 5_000;

  // Group chronologically per consumer & time window
  const sorted = [...filtered].sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime());
  const windowCounts = new Map<string, number>();
  const consumerStats = new Map<string, { name: string; evaluated: number; exceeded: number }>();
  const endpointStats = new Map<string, { evaluated: number; exceeded: number }>();
  const timelineMap = new Map<string, { total: number; allowed: number; exceeded: number }>();
  const affectedSellers = new Set<string>();

  let totalExceeded = 0;
  let peakObservedInWindow = 0;

  for (const ev of sorted) {
    const cId = ev.apiConsumerId || 'unattributed';
    const cName = ev.consumerName || cId;
    const bucketIdx = Math.floor(ev.occurredAt.getTime() / windowMs);
    const key = `${cId}::${bucketIdx}`;
    const count = (windowCounts.get(key) || 0) + 1;
    windowCounts.set(key, count);
    if (count > peakObservedInWindow) peakObservedInWindow = count;

    const isExceeded = count > limit;
    if (isExceeded) {
      totalExceeded++;
      if (ev.sellerId) affectedSellers.add(ev.sellerId);
    }

    const cs = consumerStats.get(cId) || { name: cName, evaluated: 0, exceeded: 0 };
    cs.evaluated++;
    if (isExceeded) cs.exceeded++;
    consumerStats.set(cId, cs);

    const es = endpointStats.get(ev.endpointTemplate) || { evaluated: 0, exceeded: 0 };
    es.evaluated++;
    if (isExceeded) es.exceeded++;
    endpointStats.set(ev.endpointTemplate, es);

    const timeBucket = ev.occurredAt.toISOString().slice(5, 13) + ':00';
    const ts = timelineMap.get(timeBucket) || { total: 0, allowed: 0, exceeded: 0 };
    ts.total++;
    if (isExceeded) ts.exceeded++;
    else ts.allowed++;
    timelineMap.set(timeBucket, ts);
  }

  const topAffectedConsumers = Array.from(consumerStats.entries())
    .map(([id, c]) => ({
      id,
      name: c.name,
      evaluated: c.evaluated,
      exceeded: c.exceeded,
      disruptionPct: Number(((c.exceeded / Math.max(1, c.evaluated)) * 100).toFixed(2)),
    }))
    .filter((c) => c.exceeded > 0)
    .sort((a, b) => b.exceeded - a.exceeded)
    .slice(0, 8);

  const topAffectedEndpoints = Array.from(endpointStats.entries())
    .map(([endpoint, e]) => ({
      endpoint,
      evaluated: e.evaluated,
      exceeded: e.exceeded,
    }))
    .filter((e) => e.exceeded > 0)
    .sort((a, b) => b.exceeded - a.exceeded)
    .slice(0, 8);

  const timelineComparison = Array.from(timelineMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-24)
    .map(([bucket, val]) => ({ bucket, ...val }));

  const disruptionPct = Number(((totalExceeded / filtered.length) * 100).toFixed(2));

  const recommendationsEn: string[] = [];
  const recommendationsFr: string[] = [];
  if (disruptionPct === 0) {
    recommendationsEn.push('Zero observed requests exceeded this threshold during the evaluated historical window.');
    recommendationsFr.push('Aucune requête observée n\'a dépassé ce seuil sur la fenêtre historique évaluée.');
  } else if (disruptionPct < 5) {
    recommendationsEn.push(`Low estimated disruption (${disruptionPct}%). Consider notifying the ${topAffectedConsumers.length} affected consumer(s) prior to human approval.`);
    recommendationsFr.push(`Perturbation estimée faible (${disruptionPct} %). Envisagez d'informer les ${topAffectedConsumers.length} consommateur(s) concerné(s) avant validation humaine.`);
  } else {
    recommendationsEn.push(`Significant disruption (${disruptionPct}%). Review peak observed window volume (${peakObservedInWindow}) and consider raising the threshold or creating a dedicated exception policy.`);
    recommendationsFr.push(`Perturbation notable (${disruptionPct} %). Examinez le pic observé (${peakObservedInWindow}) et envisagez de relever le seuil ou de créer une politique d'exception.`);
  }
  recommendationsEn.push('Simulation runs strictly in the local evaluator; no external API traffic is blocked automatically.');
  recommendationsFr.push('La simulation s\'exécute uniquement dans l\'évaluateur local ; aucun trafic API externe n\'est bloqué automatiquement.');

  return {
    totalEvaluatedRequests: filtered.length,
    exceededRequests: totalExceeded,
    affectedConsumersCount: topAffectedConsumers.length,
    affectedSellersCount: affectedSellers.size,
    disruptionPct,
    peakObservedInWindow,
    topAffectedConsumers,
    topAffectedEndpoints,
    timelineComparison,
    recommendationsEn,
    recommendationsFr,
  };
}
