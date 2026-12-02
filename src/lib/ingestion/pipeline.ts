import { and, desc, eq, gte } from 'drizzle-orm';
import { db } from '@/db/client';
import {
  alerts,
  anomalies,
  apiConsumers,
  apiEvents,
  classificationRules,
  credentialMetadata,
  dataSources,
  endpointDefinitions,
  healthMetrics,
  ingestionJobs,
  integrations,
  notifications,
  sellers,
} from '@/db/schema';
import { createId } from '@/lib/utils';
import {
  normalizeRawEvent,
  type NormalizedApiEvent,
  type RawEventInput,
} from './normalizer';
import { computeHealthScore, deriveSellerStatus, type EventMetricRow } from '@/lib/analytics/engine';
import { detectAnomaliesFromEvents } from '@/lib/anomaly/detector';

export interface IngestionBatchResult {
  jobId: string;
  totalRows: number;
  acceptedRows: number;
  duplicateRows: number;
  rejectedRows: number;
  errorSamples: string[];
  anomaliesCreated: number;
}

export async function ingestRawEventsBatch(params: {
  organizationId: string;
  sourceType: string;
  dataSourceId?: string | null;
  filename?: string | null;
  createdByUserId?: string | null;
  rawRows: RawEventInput[];
  runAnomalyScan?: boolean;
}): Promise<IngestionBatchResult> {
  const { organizationId, sourceType, dataSourceId, filename, createdByUserId, rawRows } = params;
  const jobId = createId('job');

  await db.insert(ingestionJobs).values({
    id: jobId,
    organizationId,
    dataSourceId: dataSourceId ?? null,
    sourceType,
    filename: filename ?? null,
    status: 'running',
    totalRows: rawRows.length,
    createdByUserId: createdByUserId ?? null,
  });

  // Load org custom classification rules
  const orgRules = await db
    .select()
    .from(classificationRules)
    .where(and(eq(classificationRules.organizationId, organizationId), eq(classificationRules.isActive, true)));

  const customRules = orgRules.map((r) => ({
    id: r.id,
    name: r.name,
    priority: r.priority,
    methodPattern: r.methodPattern,
    pathPattern: r.pathPattern,
    category: r.category,
    isActive: r.isActive,
  }));

  const normalized: NormalizedApiEvent[] = [];
  const errorSamples: string[] = [];
  let rejectedRows = 0;

  for (let i = 0; i < rawRows.length; i++) {
    const res = normalizeRawEvent(organizationId, rawRows[i], sourceType, customRules);
    if (!res.ok) {
      rejectedRows++;
      if (errorSamples.length < 15) {
        errorSamples.push(`Row ${i + 1}: ${res.error}`);
      }
    } else {
      normalized.push(res.event);
    }
  }

  // Build caches of existing sellers & consumers in this org
  const existingSellers = await db
    .select()
    .from(sellers)
    .where(eq(sellers.organizationId, organizationId));
  const sellerMap = new Map(existingSellers.map((s) => [s.externalSellerId, s]));

  const existingConsumers = await db
    .select()
    .from(apiConsumers)
    .where(eq(apiConsumers.organizationId, organizationId));
  const consumerMap = new Map(existingConsumers.map((c) => [c.externalConsumerId, c]));

  const existingIntegrations = await db
    .select()
    .from(integrations)
    .where(eq(integrations.organizationId, organizationId));
  const integrationMap = new Map(
    existingIntegrations.map((ig) => [`${ig.apiConsumerId}::${ig.sellerId || 'none'}`, ig])
  );

  // Track which consumers access multiple sellers
  const consumerSellersSeen = new Map<string, Set<string>>();
  for (const ev of normalized) {
    if (ev.externalConsumerId && ev.externalSellerId) {
      const set = consumerSellersSeen.get(ev.externalConsumerId) || new Set<string>();
      set.add(ev.externalSellerId);
      consumerSellersSeen.set(ev.externalConsumerId, set);
    }
  }

  // Upsert missing sellers & consumers cleanly
  for (const ev of normalized) {
    if (ev.externalSellerId && !sellerMap.has(ev.externalSellerId)) {
      const newSellerId = createId('slr');
      const sellerRow = {
        id: newSellerId,
        organizationId,
        externalSellerId: ev.externalSellerId,
        name: ev.sellerName || `Seller ${ev.externalSellerId}`,
        businessCategory: 'experiences',
        region: 'EU',
        status: 'active',
        apiClientType: 'direct_partner',
        apiVersion: 'v2',
        dailyQuota: 10000,
        monthlyQuota: 250000,
        telemetryAvailable: true,
        lastActivityAt: ev.occurredAt,
        metadataJson: {},
      };
      await db.insert(sellers).values(sellerRow).onConflictDoNothing();
      sellerMap.set(ev.externalSellerId, { ...sellerRow, createdAt: new Date(), updatedAt: new Date() });
    }

    if (ev.externalConsumerId && !consumerMap.has(ev.externalConsumerId)) {
      const newConsumerId = createId('cns');
      const isMulti = (consumerSellersSeen.get(ev.externalConsumerId)?.size || 0) > 1;
      const consumerRow = {
        id: newConsumerId,
        organizationId,
        externalConsumerId: ev.externalConsumerId,
        name: ev.consumerName || ev.externalConsumerId,
        clientType: isMulti ? 'marketplace_aggregator' : 'direct_integration',
        status: 'active',
        apiVersion: 'v2',
        rpmLimit: 120,
        dailyQuota: 50000,
        isMultiSeller: isMulti,
        metadataJson: {},
      };
      await db.insert(apiConsumers).values(consumerRow).onConflictDoNothing();
      consumerMap.set(ev.externalConsumerId, { ...consumerRow, createdAt: new Date(), updatedAt: new Date() });

      // Add safe credential metadata (prefix only — never raw secret)
      await db.insert(credentialMetadata).values({
        id: createId('crd'),
        organizationId,
        apiConsumerId: newConsumerId,
        sellerId: ev.externalSellerId ? sellerMap.get(ev.externalSellerId)?.id ?? null : null,
        label: `${consumerRow.name} Primary Key`,
        keyPrefix: `aih_live_${newConsumerId.slice(-6)}`,
        scopesJson: ['availability:read', 'reservations:write'],
        status: 'active',
        lastUsedAt: ev.occurredAt,
      });
    }
  }

  let acceptedRows = 0;
  let duplicateRows = 0;
  const endpointSeen = new Set<string>();
  const touchedSellerIds = new Set<string>();

  for (const ev of normalized) {
    const sellerObj = ev.externalSellerId ? sellerMap.get(ev.externalSellerId) : undefined;
    const consumerObj = ev.externalConsumerId ? consumerMap.get(ev.externalConsumerId) : undefined;

    let integrationId: string | null = null;
    if (consumerObj) {
      const igKey = `${consumerObj.id}::${sellerObj?.id || 'none'}`;
      let ig = integrationMap.get(igKey);
      if (!ig) {
        const newIgId = createId('int');
        const newIg = {
          id: newIgId,
          organizationId,
          sellerId: sellerObj?.id ?? null,
          apiConsumerId: consumerObj.id,
          name: ev.integrationHint || `${consumerObj.name}${sellerObj ? ` → ${sellerObj.name}` : ''}`,
          integrationType: ev.operationCategory === 'webhooks' ? 'webhook' : 'rest_api',
          status: 'active',
          environment: ev.environment,
          webhookEndpointLabel: ev.operationCategory === 'webhooks' ? ev.endpointTemplate : null,
          webhookFailureCount: ev.operationCategory === 'webhooks' && ev.httpStatus >= 400 ? 1 : 0,
          lastSeenAt: ev.occurredAt,
          metadataJson: {},
        };
        await db.insert(integrations).values(newIg);
        ig = { ...newIg, createdAt: new Date(), updatedAt: new Date() };
        integrationMap.set(igKey, ig);
      }
      integrationId = ig.id;
    }

    const inserted = await db
      .insert(apiEvents)
      .values({
        id: createId('evt'),
        organizationId,
        eventHash: ev.eventHash,
        externalEventId: ev.externalEventId,
        dataSourceId: dataSourceId ?? null,
        ingestionJobId: jobId,
        apiConsumerId: consumerObj?.id ?? null,
        sellerId: sellerObj?.id ?? null,
        integrationId,
        occurredAt: ev.occurredAt,
        httpMethod: ev.httpMethod,
        endpointTemplate: ev.endpointTemplate,
        rawPathRedacted: ev.rawPathRedacted,
        operationCategory: ev.operationCategory,
        classificationConfidence: ev.classificationConfidence,
        httpStatus: ev.httpStatus,
        responseDurationMs: ev.responseDurationMs,
        responseSizeBytes: ev.responseSizeBytes,
        source: ev.source,
        environment: ev.environment,
        correlationId: ev.correlationId,
        metadataJson: ev.metadata,
      })
      .onConflictDoNothing({ target: [apiEvents.organizationId, apiEvents.eventHash] })
      .returning({ id: apiEvents.id });

    if (inserted.length > 0) {
      acceptedRows++;
      if (sellerObj) touchedSellerIds.add(sellerObj.id);
    } else {
      duplicateRows++;
    }

    const epKey = `${ev.httpMethod}|${ev.endpointTemplate}`;
    if (!endpointSeen.has(epKey)) {
      endpointSeen.add(epKey);
      await db
        .insert(endpointDefinitions)
        .values({
          id: createId('ep'),
          organizationId,
          httpMethod: ev.httpMethod,
          endpointTemplate: ev.endpointTemplate,
          category: ev.operationCategory,
          isCustom: false,
        })
        .onConflictDoNothing();
    }
  }

  // Update ingestion job & data source
  const jobStatus =
    rejectedRows > 0 && acceptedRows === 0
      ? 'failed'
      : rejectedRows > 0
        ? 'completed_with_errors'
        : 'completed';

  await db
    .update(ingestionJobs)
    .set({
      status: jobStatus,
      acceptedRows,
      duplicateRows,
      rejectedRows,
      errorSampleJson: errorSamples,
      completedAt: new Date(),
    })
    .where(eq(ingestionJobs.id, jobId));

  if (dataSourceId) {
    const dsRows = await db
      .select()
      .from(dataSources)
      .where(and(eq(dataSources.id, dataSourceId), eq(dataSources.organizationId, organizationId)))
      .limit(1);
    const prevTotal = dsRows[0]?.totalEventsIngested || 0;
    await db
      .update(dataSources)
      .set({
        status: jobStatus === 'failed' ? 'error' : 'connected',
        lastIngestedAt: new Date(),
        lastError: jobStatus === 'failed' ? errorSamples[0] || 'Ingestion failed' : null,
        totalEventsIngested: prevTotal + acceptedRows,
        updatedAt: new Date(),
      })
      .where(eq(dataSources.id, dataSourceId));
  }

  // Update seller lastActivityAt and health snapshot
  for (const sId of touchedSellerIds) {
    const sEvents = await db
      .select()
      .from(apiEvents)
      .where(and(eq(apiEvents.organizationId, organizationId), eq(apiEvents.sellerId, sId)))
      .orderBy(desc(apiEvents.occurredAt))
      .limit(2000);

    const metricRows: EventMetricRow[] = sEvents.map((e) => ({
      id: e.id,
      occurredAt: e.occurredAt,
      httpMethod: e.httpMethod,
      endpointTemplate: e.endpointTemplate,
      operationCategory: e.operationCategory,
      httpStatus: e.httpStatus,
      responseDurationMs: e.responseDurationMs,
      responseSizeBytes: e.responseSizeBytes,
      sellerId: e.sellerId,
      apiConsumerId: e.apiConsumerId,
    }));

    const health = computeHealthScore(metricRows);
    const sellerObj = Array.from(sellerMap.values()).find((s) => s.id === sId);
    const last24h = metricRows.filter(
      (m) => m.occurredAt.getTime() >= Date.now() - 24 * 60 * 60 * 1000
    ).length;
    const quotaPct = sellerObj ? (last24h / Math.max(1, sellerObj.dailyQuota)) * 100 : 0;

    await db
      .update(sellers)
      .set({
        lastActivityAt: sEvents[0]?.occurredAt ?? new Date(),
        status: deriveSellerStatus({
          baseStatus: sellerObj?.status,
          telemetryAvailable: sellerObj?.telemetryAvailable ?? true,
          requestCount: metricRows.length,
          quotaUsagePct: quotaPct,
          openHighAlerts: 0,
          hasCredentials: true,
        }),
        updatedAt: new Date(),
      })
      .where(eq(sellers.id, sId));

    await db.insert(healthMetrics).values({
      id: createId('hlth'),
      organizationId,
      sellerId: sId,
      windowHours: 24,
      requestCount: health.requestCount,
      successRate: health.successRate,
      errorRate: health.errorRate,
      authErrorRate: health.authErrorRate,
      p50LatencyMs: health.p50LatencyMs,
      p95LatencyMs: health.p95LatencyMs,
      p99LatencyMs: health.p99LatencyMs,
      webhookFailureRate: health.webhookFailureRate,
      healthScore: health.healthScore,
      healthStatus: health.healthStatus,
      factorBreakdownJson: health.factorBreakdown,
    });
  }

  let anomaliesCreated = 0;
  if (params.runAnomalyScan !== false && acceptedRows > 0) {
    anomaliesCreated = await runOrganizationAnomalyScan(organizationId);
  }

  return {
    jobId,
    totalRows: rawRows.length,
    acceptedRows,
    duplicateRows,
    rejectedRows,
    errorSamples,
    anomaliesCreated,
  };
}

export async function runOrganizationAnomalyScan(organizationId: string): Promise<number> {
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [evRows, sellerRows, consumerRows, existingAlerts] = await Promise.all([
    db
      .select()
      .from(apiEvents)
      .where(and(eq(apiEvents.organizationId, organizationId), gte(apiEvents.occurredAt, cutoff)))
      .orderBy(desc(apiEvents.occurredAt))
      .limit(5000),
    db.select().from(sellers).where(eq(sellers.organizationId, organizationId)),
    db.select().from(apiConsumers).where(eq(apiConsumers.organizationId, organizationId)),
    db
      .select({ ruleCode: alerts.ruleCode, sellerId: alerts.sellerId, status: alerts.status })
      .from(alerts)
      .where(eq(alerts.organizationId, organizationId)),
  ]);

  const sellerNameById = new Map(sellerRows.map((s) => [s.id, s.name]));
  const sellerQuotas = Object.fromEntries(sellerRows.map((s) => [s.id, s.dailyQuota]));
  const consumerNameById = new Map(consumerRows.map((c) => [c.id, c.name]));

  const metricRows: EventMetricRow[] = evRows.map((e) => ({
    id: e.id,
    occurredAt: e.occurredAt,
    httpMethod: e.httpMethod,
    endpointTemplate: e.endpointTemplate,
    operationCategory: e.operationCategory,
    httpStatus: e.httpStatus,
    responseDurationMs: e.responseDurationMs,
    responseSizeBytes: e.responseSizeBytes,
    sellerId: e.sellerId,
    sellerName: e.sellerId ? sellerNameById.get(e.sellerId) ?? null : null,
    apiConsumerId: e.apiConsumerId,
    consumerName: e.apiConsumerId ? consumerNameById.get(e.apiConsumerId) ?? null : null,
  }));

  const candidates = detectAnomaliesFromEvents(metricRows, sellerQuotas);
  const openKeys = new Set(
    existingAlerts
      .filter((a) => a.status !== 'resolved' && a.status !== 'false_positive')
      .map((a) => `${a.ruleCode}::${a.sellerId || 'org'}`)
  );

  let created = 0;
  for (const cand of candidates) {
    const dedupeKey = `${cand.ruleCode}::${cand.sellerId || 'org'}`;
    if (openKeys.has(dedupeKey)) continue;

    const anomalyId = createId('anm');
    const alertId = createId('alt');

    await db.insert(anomalies).values({
      id: anomalyId,
      organizationId,
      sellerId: cand.sellerId,
      apiConsumerId: cand.apiConsumerId,
      ruleCode: cand.ruleCode,
      category: cand.category,
      severity: cand.severity,
      baselineValue: cand.baselineValue,
      observedValue: cand.observedValue,
      relativeChangePct: cand.relativeChangePct,
      thresholdValue: cand.thresholdValue,
      evidenceEventIdsJson: cand.evidenceEventIds,
      detailsJson: cand.evidenceSummary,
    });

    await db.insert(alerts).values({
      id: alertId,
      organizationId,
      anomalyId,
      sellerId: cand.sellerId,
      apiConsumerId: cand.apiConsumerId,
      ruleCode: cand.ruleCode,
      titleEn: cand.titleEn,
      titleFr: cand.titleFr,
      severity: cand.severity,
      status: 'open',
      summaryEn: cand.summaryEn,
      summaryFr: cand.summaryFr,
      detectionReasonEn: cand.detectionReasonEn,
      detectionReasonFr: cand.detectionReasonFr,
      evidenceJson: {
        ...cand.evidenceSummary,
        sampleEventIds: cand.evidenceEventIds,
      },
      explanationsEnJson: cand.explanationsEn,
      explanationsFrJson: cand.explanationsFr,
      recommendationsEnJson: cand.recommendationsEn,
      recommendationsFrJson: cand.recommendationsFr,
    });

    await db.insert(notifications).values({
      id: createId('ntf'),
      organizationId,
      alertId,
      channel: 'in_app',
      dedupeKey: `alert:${dedupeKey}:${new Date().toISOString().slice(0, 10)}`,
      title: cand.titleEn,
      body: cand.summaryEn,
      severity: cand.severity,
      isRead: false,
      deliveredStatus: 'delivered',
    });

    if (cand.sellerId && (cand.severity === 'high' || cand.severity === 'critical')) {
      await db
        .update(sellers)
        .set({ status: 'anomaly_detected', updatedAt: new Date() })
        .where(and(eq(sellers.id, cand.sellerId), eq(sellers.organizationId, organizationId)));
    }

    openKeys.add(dedupeKey);
    created++;
  }

  return created;
}
