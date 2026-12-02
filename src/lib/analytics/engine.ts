export interface EventMetricRow {
  id: string;
  occurredAt: Date;
  httpMethod: string;
  endpointTemplate: string;
  operationCategory: string;
  httpStatus: number;
  responseDurationMs: number;
  responseSizeBytes: number;
  sellerId: string | null;
  sellerName?: string | null;
  apiConsumerId: string | null;
  consumerName?: string | null;
  integrationId?: string | null;
  environment?: string;
}

export interface HealthScoreResult {
  requestCount: number;
  successRate: number;
  errorRate: number;
  authErrorRate: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  webhookFailureRate: number;
  healthScore: number | null;
  healthStatus: 'healthy' | 'degraded' | 'critical' | 'insufficient_data';
  factorBreakdown: {
    minimumRequiredRequests: number;
    successScore: number | null;
    latencyScore: number | null;
    authScore: number | null;
    webhookScore: number | null;
    weights: { success: number; latency: number; auth: number; webhook: number };
  };
}

export const MIN_REQUESTS_FOR_HEALTH_SCORE = 20;

export function percentile(sortedNumbers: number[], p: number): number {
  if (sortedNumbers.length === 0) return 0;
  const idx = Math.min(
    sortedNumbers.length - 1,
    Math.max(0, Math.ceil((p / 100) * sortedNumbers.length) - 1)
  );
  return Math.round(sortedNumbers[idx]);
}

export function computeHealthScore(
  events: EventMetricRow[],
  webhookFailureCount = 0
): HealthScoreResult {
  const count = events.length;
  const durations = events.map((e) => e.responseDurationMs).sort((a, b) => a - b);

  if (count === 0) {
    return {
      requestCount: 0,
      successRate: 0,
      errorRate: 0,
      authErrorRate: 0,
      p50LatencyMs: 0,
      p95LatencyMs: 0,
      p99LatencyMs: 0,
      webhookFailureRate: 0,
      healthScore: null,
      healthStatus: 'insufficient_data',
      factorBreakdown: {
        minimumRequiredRequests: MIN_REQUESTS_FOR_HEALTH_SCORE,
        successScore: null,
        latencyScore: null,
        authScore: null,
        webhookScore: null,
        weights: { success: 40, latency: 25, auth: 20, webhook: 15 },
      },
    };
  }

  let success = 0;
  let errors = 0;
  let authErrors = 0;
  let webhookEvents = 0;
  let webhookErrors = 0;

  for (const ev of events) {
    if (ev.httpStatus >= 200 && ev.httpStatus < 400) success++;
    if (ev.httpStatus >= 400) errors++;
    if (ev.httpStatus === 401 || ev.httpStatus === 403) authErrors++;
    if (ev.operationCategory === 'webhooks') {
      webhookEvents++;
      if (ev.httpStatus >= 400) webhookErrors++;
    }
  }

  const successRate = Number(((success / count) * 100).toFixed(2));
  const errorRate = Number(((errors / count) * 100).toFixed(2));
  const authErrorRate = Number(((authErrors / count) * 100).toFixed(2));
  const p50LatencyMs = percentile(durations, 50);
  const p95LatencyMs = percentile(durations, 95);
  const p99LatencyMs = percentile(durations, 99);
  const totalWebhookSignals = webhookEvents + webhookFailureCount;
  const webhookFailureRate =
    totalWebhookSignals > 0
      ? Number((((webhookErrors + webhookFailureCount) / totalWebhookSignals) * 100).toFixed(2))
      : 0;

  if (count < MIN_REQUESTS_FOR_HEALTH_SCORE) {
    return {
      requestCount: count,
      successRate,
      errorRate,
      authErrorRate,
      p50LatencyMs,
      p95LatencyMs,
      p99LatencyMs,
      webhookFailureRate,
      healthScore: null,
      healthStatus: 'insufficient_data',
      factorBreakdown: {
        minimumRequiredRequests: MIN_REQUESTS_FOR_HEALTH_SCORE,
        successScore: null,
        latencyScore: null,
        authScore: null,
        webhookScore: null,
        weights: { success: 40, latency: 25, auth: 20, webhook: 15 },
      },
    };
  }

  // Documented technical indicator scoring (0–100 each)
  const successScore = Math.max(0, Math.min(100, Math.round(100 - Math.max(0, 100 - successRate) * 4)));
  const latencyScore = Math.max(
    0,
    Math.min(100, p95LatencyMs <= 200 ? 100 : Math.round(100 - ((p95LatencyMs - 200) / 1400) * 100))
  );
  const authScore = Math.max(0, Math.min(100, Math.round(100 - authErrorRate * 5)));
  const webhookScore = Math.max(0, Math.min(100, Math.round(100 - webhookFailureRate * 3)));

  const healthScore = Math.round(
    successScore * 0.4 + latencyScore * 0.25 + authScore * 0.2 + webhookScore * 0.15
  );

  const healthStatus =
    healthScore >= 82 ? 'healthy' : healthScore >= 60 ? 'degraded' : 'critical';

  return {
    requestCount: count,
    successRate,
    errorRate,
    authErrorRate,
    p50LatencyMs,
    p95LatencyMs,
    p99LatencyMs,
    webhookFailureRate,
    healthScore,
    healthStatus,
    factorBreakdown: {
      minimumRequiredRequests: MIN_REQUESTS_FOR_HEALTH_SCORE,
      successScore,
      latencyScore,
      authScore,
      webhookScore,
      weights: { success: 40, latency: 25, auth: 20, webhook: 15 },
    },
  };
}

export interface DashboardAnalyticsPayload {
  kpis: {
    totalRequests: number;
    activeConsumers: number;
    connectedSellers: number;
    successRate: number;
    errorRate: number;
    p95LatencyMs: number;
    openAlerts: number;
    activeIntegrations: number;
  };
  requestsOverTime: Array<{
    bucket: string;
    requests: number;
    errors: number;
    errorRate: number;
    authErrors: number;
    p50Ms: number;
    p95Ms: number;
  }>;
  usageByCategory: Array<{ category: string; requests: number; sharePct: number }>;
  topConsumers: Array<{ id: string; name: string; requests: number; errorRate: number; quotaPct: number }>;
  endpointActivity: Array<{
    endpoint: string;
    method: string;
    category: string;
    requests: number;
    errorRate: number;
    p95Ms: number;
  }>;
  platformHealth: HealthScoreResult;
}

export function computeDashboardAnalytics(params: {
  events: EventMetricRow[];
  openAlertsCount: number;
  activeIntegrationsCount: number;
  consumerQuotas?: Record<string, number>;
  rangeHours: number;
}): DashboardAnalyticsPayload {
  const { events, openAlertsCount, activeIntegrationsCount, consumerQuotas = {}, rangeHours } = params;
  const platformHealth = computeHealthScore(events);

  const activeConsumersSet = new Set<string>();
  const connectedSellersSet = new Set<string>();
  const catMap = new Map<string, number>();
  const consumerMap = new Map<string, { name: string; total: number; errors: number }>();
  const endpointMap = new Map<
    string,
    { endpoint: string; method: string; category: string; total: number; errors: number; durations: number[] }
  >();
  const bucketMap = new Map<
    string,
    { requests: number; errors: number; authErrors: number; durations: number[] }
  >();

  const bucketByDay = rangeHours > 72;

  for (const ev of events) {
    if (ev.apiConsumerId) activeConsumersSet.add(ev.apiConsumerId);
    if (ev.sellerId) connectedSellersSet.add(ev.sellerId);

    catMap.set(ev.operationCategory, (catMap.get(ev.operationCategory) || 0) + 1);

    const cKey = ev.apiConsumerId || 'unattributed';
    const cEntry = consumerMap.get(cKey) || { name: ev.consumerName || cKey, total: 0, errors: 0 };
    cEntry.total += 1;
    if (ev.httpStatus >= 400) cEntry.errors += 1;
    consumerMap.set(cKey, cEntry);

    const epKey = `${ev.httpMethod} ${ev.endpointTemplate}`;
    const epEntry = endpointMap.get(epKey) || {
      endpoint: ev.endpointTemplate,
      method: ev.httpMethod,
      category: ev.operationCategory,
      total: 0,
      errors: 0,
      durations: [],
    };
    epEntry.total += 1;
    if (ev.httpStatus >= 400) epEntry.errors += 1;
    epEntry.durations.push(ev.responseDurationMs);
    endpointMap.set(epKey, epEntry);

    const iso = ev.occurredAt.toISOString();
    const bucketKey = bucketByDay ? iso.slice(0, 10) : `${iso.slice(5, 10)} ${iso.slice(11, 13)}:00`;
    const bEntry = bucketMap.get(bucketKey) || { requests: 0, errors: 0, authErrors: 0, durations: [] };
    bEntry.requests += 1;
    if (ev.httpStatus >= 400) bEntry.errors += 1;
    if (ev.httpStatus === 401 || ev.httpStatus === 403 || ev.httpStatus === 429) bEntry.authErrors += 1;
    bEntry.durations.push(ev.responseDurationMs);
    bucketMap.set(bucketKey, bEntry);
  }

  const total = events.length;
  const requestsOverTime = Array.from(bucketMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([bucket, val]) => {
      const sorted = val.durations.sort((a, b) => a - b);
      return {
        bucket,
        requests: val.requests,
        errors: val.errors,
        errorRate: val.requests > 0 ? Number(((val.errors / val.requests) * 100).toFixed(2)) : 0,
        authErrors: val.authErrors,
        p50Ms: percentile(sorted, 50),
        p95Ms: percentile(sorted, 95),
      };
    });

  const usageByCategory = Array.from(catMap.entries())
    .map(([category, requests]) => ({
      category,
      requests,
      sharePct: total > 0 ? Number(((requests / total) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.requests - a.requests);

  const topConsumers = Array.from(consumerMap.entries())
    .map(([id, c]) => {
      const quota = consumerQuotas[id] || 5000;
      return {
        id,
        name: c.name,
        requests: c.total,
        errorRate: c.total > 0 ? Number(((c.errors / c.total) * 100).toFixed(2)) : 0,
        quotaPct: Math.min(150, Number(((c.total / Math.max(1, quota)) * 100).toFixed(1))),
      };
    })
    .sort((a, b) => b.requests - a.requests)
    .slice(0, 8);

  const endpointActivity = Array.from(endpointMap.values())
    .map((ep) => {
      const sorted = ep.durations.sort((a, b) => a - b);
      return {
        endpoint: ep.endpoint,
        method: ep.method,
        category: ep.category,
        requests: ep.total,
        errorRate: ep.total > 0 ? Number(((ep.errors / ep.total) * 100).toFixed(2)) : 0,
        p95Ms: percentile(sorted, 95),
      };
    })
    .sort((a, b) => b.requests - a.requests)
    .slice(0, 10);

  return {
    kpis: {
      totalRequests: total,
      activeConsumers: activeConsumersSet.size,
      connectedSellers: connectedSellersSet.size,
      successRate: platformHealth.successRate,
      errorRate: platformHealth.errorRate,
      p95LatencyMs: platformHealth.p95LatencyMs,
      openAlerts: openAlertsCount,
      activeIntegrations: activeIntegrationsCount,
    },
    requestsOverTime,
    usageByCategory,
    topConsumers,
    endpointActivity,
    platformHealth,
  };
}

export function deriveSellerStatus(params: {
  baseStatus?: string;
  telemetryAvailable: boolean;
  requestCount: number;
  quotaUsagePct: number;
  openHighAlerts: number;
  hasCredentials: boolean;
}):
  | 'no_api_access'
  | 'credentials_issued'
  | 'active'
  | 'inactive'
  | 'approaching_quota'
  | 'anomaly_detected'
  | 'suspended'
  | 'unknown_activity' {
  if (params.baseStatus === 'suspended') return 'suspended';
  if (params.baseStatus === 'no_api_access') return 'no_api_access';
  // Never assume inactive when telemetry is unavailable
  if (!params.telemetryAvailable) return 'unknown_activity';
  if (params.openHighAlerts > 0) return 'anomaly_detected';
  if (params.quotaUsagePct >= 80) return 'approaching_quota';
  if (params.requestCount > 0) return 'active';
  if (params.hasCredentials) return 'credentials_issued';
  return 'inactive';
}
