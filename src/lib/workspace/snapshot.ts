import { and, desc, eq, gte } from 'drizzle-orm';
import { db } from '@/db/client';
import {
  alerts,
  apiConsumers,
  apiEvents,
  auditEvents,
  classificationRules,
  credentialMetadata,
  dataSources,
  ingestionJobs,
  integrations,
  internalNotes,
  notificationChannels,
  notifications,
  organizations,
  policies,
  policySimulations,
  policyVersions,
  sellers,
  subscriptionMetadata,
  users,
} from '@/db/schema';
import {
  computeDashboardAnalytics,
  computeHealthScore,
  deriveSellerStatus,
  type EventMetricRow,
} from '@/lib/analytics/engine';

export async function loadOrganizationWorkspaceState(
  organizationId: string,
  range: '24h' | '7d' | '30d' | '90d' = '7d'
) {
  const rangeHours = range === '24h' ? 24 : range === '7d' ? 168 : range === '30d' ? 720 : 2160;
  const cutoff = new Date(Date.now() - rangeHours * 3600 * 1000);

  const [
    orgRows,
    evRows,
    sellerRows,
    consumerRows,
    integrationRows,
    credRows,
    alertRows,
    noteRows,
    policyRows,
    versionRows,
    simRows,
    dsRows,
    jobRows,
    ruleRows,
    notifRows,
    channelRows,
    subRows,
    auditRows,
  ] = await Promise.all([
    db.select().from(organizations).where(eq(organizations.id, organizationId)).limit(1),
    db
      .select()
      .from(apiEvents)
      .where(and(eq(apiEvents.organizationId, organizationId), gte(apiEvents.occurredAt, cutoff)))
      .orderBy(desc(apiEvents.occurredAt))
      .limit(5000),
    db.select().from(sellers).where(eq(sellers.organizationId, organizationId)),
    db.select().from(apiConsumers).where(eq(apiConsumers.organizationId, organizationId)),
    db.select().from(integrations).where(eq(integrations.organizationId, organizationId)),
    db.select().from(credentialMetadata).where(eq(credentialMetadata.organizationId, organizationId)),
    db
      .select()
      .from(alerts)
      .where(eq(alerts.organizationId, organizationId))
      .orderBy(desc(alerts.createdAt))
      .limit(100),
    db
      .select({
        id: internalNotes.id,
        entityType: internalNotes.entityType,
        entityId: internalNotes.entityId,
        authorUserId: internalNotes.authorUserId,
        authorName: users.name,
        content: internalNotes.content,
        isEdited: internalNotes.isEdited,
        createdAt: internalNotes.createdAt,
        updatedAt: internalNotes.updatedAt,
      })
      .from(internalNotes)
      .innerJoin(users, eq(internalNotes.authorUserId, users.id))
      .where(eq(internalNotes.organizationId, organizationId))
      .orderBy(desc(internalNotes.createdAt))
      .limit(200),
    db
      .select()
      .from(policies)
      .where(eq(policies.organizationId, organizationId))
      .orderBy(desc(policies.updatedAt)),
    db
      .select()
      .from(policyVersions)
      .where(eq(policyVersions.organizationId, organizationId))
      .orderBy(desc(policyVersions.versionNumber)),
    db
      .select()
      .from(policySimulations)
      .where(eq(policySimulations.organizationId, organizationId))
      .orderBy(desc(policySimulations.createdAt))
      .limit(15),
    db
      .select()
      .from(dataSources)
      .where(eq(dataSources.organizationId, organizationId))
      .orderBy(desc(dataSources.createdAt)),
    db
      .select()
      .from(ingestionJobs)
      .where(eq(ingestionJobs.organizationId, organizationId))
      .orderBy(desc(ingestionJobs.createdAt))
      .limit(25),
    db
      .select()
      .from(classificationRules)
      .where(eq(classificationRules.organizationId, organizationId))
      .orderBy(classificationRules.priority),
    db
      .select()
      .from(notifications)
      .where(eq(notifications.organizationId, organizationId))
      .orderBy(desc(notifications.createdAt))
      .limit(30),
    db
      .select()
      .from(notificationChannels)
      .where(eq(notificationChannels.organizationId, organizationId)),
    db
      .select()
      .from(subscriptionMetadata)
      .where(eq(subscriptionMetadata.organizationId, organizationId))
      .limit(1),
    db
      .select({
        id: auditEvents.id,
        action: auditEvents.action,
        targetType: auditEvents.targetType,
        targetId: auditEvents.targetId,
        metadataJson: auditEvents.metadataJson,
        createdAt: auditEvents.createdAt,
        actorName: users.name,
      })
      .from(auditEvents)
      .leftJoin(users, eq(auditEvents.actorUserId, users.id))
      .where(eq(auditEvents.organizationId, organizationId))
      .orderBy(desc(auditEvents.createdAt))
      .limit(40),
  ]);

  const sellerNameById = new Map(sellerRows.map((s) => [s.id, s.name]));
  const consumerNameById = new Map(consumerRows.map((c) => [c.id, c.name]));
  const consumerQuotas = Object.fromEntries(consumerRows.map((c) => [c.id, c.dailyQuota]));

  const metricEvents: EventMetricRow[] = evRows.map((e) => ({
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
    integrationId: e.integrationId,
    environment: e.environment,
  }));

  const openAlerts = alertRows.filter((a) => a.status !== 'resolved' && a.status !== 'false_positive');
  const analytics = computeDashboardAnalytics({
    events: metricEvents,
    openAlertsCount: openAlerts.length,
    activeIntegrationsCount: integrationRows.filter((i) => i.status === 'active').length,
    consumerQuotas,
    rangeHours,
  });

  const eventsBySeller = new Map<string, EventMetricRow[]>();
  const last24hCutoff = Date.now() - 24 * 3600 * 1000;
  const last24hCount = new Map<string, number>();

  for (const ev of metricEvents) {
    if (!ev.sellerId) continue;
    const arr = eventsBySeller.get(ev.sellerId) || [];
    arr.push(ev);
    eventsBySeller.set(ev.sellerId, arr);
    if (ev.occurredAt.getTime() >= last24hCutoff) {
      last24hCount.set(ev.sellerId, (last24hCount.get(ev.sellerId) || 0) + 1);
    }
  }

  const enrichedSellers = sellerRows.map((s) => {
    const sEvents = eventsBySeller.get(s.id) || [];
    const sIntegrations = integrationRows.filter((i) => i.sellerId === s.id);
    const webhookFails = sIntegrations.reduce((sum, i) => sum + i.webhookFailureCount, 0);
    const health = computeHealthScore(sEvents, webhookFails);
    const sOpenAlerts = openAlerts.filter((a) => a.sellerId === s.id);
    const highAlerts = sOpenAlerts.filter((a) => a.severity === 'high' || a.severity === 'critical').length;
    const req24h = last24hCount.get(s.id) || 0;
    const quotaUsagePct = s.dailyQuota > 0 ? Math.min(200, Math.round((req24h / s.dailyQuota) * 100)) : 0;
    const hasCreds = credRows.some((c) => c.sellerId === s.id) || sIntegrations.length > 0;
    const consumerNames = Array.from(
      new Set(
        sIntegrations
          .map((i) => consumerNameById.get(i.apiConsumerId) || i.apiConsumerId)
          .filter(Boolean)
      )
    );

    return {
      id: s.id,
      externalSellerId: s.externalSellerId,
      name: s.name,
      businessCategory: s.businessCategory,
      region: s.region,
      status: deriveSellerStatus({
        baseStatus: s.status,
        telemetryAvailable: s.telemetryAvailable,
        requestCount: sEvents.length,
        quotaUsagePct,
        openHighAlerts: highAlerts,
        hasCredentials: hasCreds,
      }),
      apiClientType: s.apiClientType,
      apiVersion: s.apiVersion,
      integrationsCount: sIntegrations.length,
      requests: sEvents.length,
      lastActivityAt: (sEvents[0]?.occurredAt || s.lastActivityAt)?.toISOString() ?? null,
      successRate: health.successRate,
      errorRate: health.errorRate,
      quotaUsagePct,
      dailyQuota: s.dailyQuota,
      openAlerts: sOpenAlerts.length,
      health,
      telemetryAvailable: s.telemetryAvailable,
      consumerNames,
    };
  });

  const formattedAlerts = alertRows.map((a) => ({
    id: a.id,
    ruleCode: a.ruleCode,
    sellerId: a.sellerId,
    sellerName: a.sellerId ? sellerNameById.get(a.sellerId) || a.sellerId : 'Organization-Wide',
    apiConsumerId: a.apiConsumerId,
    consumerName: a.apiConsumerId ? consumerNameById.get(a.apiConsumerId) || a.apiConsumerId : 'API Consumer',
    severity: a.severity as 'informational' | 'low' | 'medium' | 'high' | 'critical',
    status: a.status as 'open' | 'acknowledged' | 'investigating' | 'escalated' | 'resolved' | 'false_positive',
    assignee: a.assignedToUserId,
    titleEn: a.titleEn,
    titleFr: a.titleFr,
    summaryEn: a.summaryEn,
    summaryFr: a.summaryFr,
    detectionReasonEn: a.detectionReasonEn,
    detectionReasonFr: a.detectionReasonFr,
    explanationsEn: a.explanationsEnJson,
    explanationsFr: a.explanationsFrJson,
    recommendationsEn: a.recommendationsEnJson,
    recommendationsFr: a.recommendationsFrJson,
    evidence: a.evidenceJson,
    createdAt: a.createdAt.toISOString(),
  }));

  const latestVersionByPolicy = new Map<string, (typeof versionRows)[number]>();
  for (const v of versionRows) {
    if (!latestVersionByPolicy.has(v.policyId)) {
      latestVersionByPolicy.set(v.policyId, v);
    }
  }

  const formattedPolicies = policyRows.map((p) => {
    const ver = latestVersionByPolicy.get(p.id);
    const cfg = (ver?.configJson || {}) as Record<string, unknown>;
    return {
      id: p.id,
      name: p.name,
      description: p.description,
      policyType: p.policyType,
      limitValue: Number(cfg.limitValue || 120),
      endpointPattern: p.endpointPattern,
      targetSellerId: p.targetSellerId,
      status: p.status,
      versionNumber: p.activeVersionNumber,
      approvalStatus: ver?.approvalStatus || 'draft',
      rollbackPlan: ver?.rollbackPlan || '',
      updatedAt: p.updatedAt.toISOString(),
    };
  });

  return {
    organization: orgRows[0] || null,
    range,
    analytics,
    sellers: enrichedSellers,
    alerts: formattedAlerts,
    notes: noteRows.map((n) => ({
      id: n.id,
      entityType: n.entityType as 'alert' | 'seller',
      entityId: n.entityId,
      authorUserId: n.authorUserId,
      authorName: n.authorName,
      content: n.content,
      isEdited: n.isEdited,
      createdAt: n.createdAt.toISOString(),
      updatedAt: n.updatedAt.toISOString(),
    })),
    policies: formattedPolicies,
    simulations: simRows.map((s) => ({
      id: s.id,
      createdAt: s.createdAt.toISOString(),
      input: s.configSnapshotJson,
      result: {
        totalEvaluatedRequests: s.totalEvaluatedRequests,
        exceededRequests: s.exceededRequests,
        affectedConsumersCount: s.affectedConsumersCount,
        affectedSellersCount: s.affectedSellersCount,
        disruptionPct: s.disruptionPct,
        ...(s.resultsJson as Record<string, unknown>),
      },
    })),
    eventsSample: metricEvents.slice(0, 250),
    dataSources: dsRows.map((d) => ({
      id: d.id,
      name: d.name,
      sourceType: d.sourceType,
      status: d.status,
      webhookKeyPrefix: d.webhookKeyPrefix,
      lastIngestedAt: d.lastIngestedAt?.toISOString() ?? null,
      lastError: d.lastError,
      totalEventsIngested: d.totalEventsIngested,
    })),
    ingestionJobs: jobRows.map((j) => ({
      id: j.id,
      sourceType: j.sourceType,
      filename: j.filename,
      status: j.status,
      totalRows: j.totalRows,
      acceptedRows: j.acceptedRows,
      duplicateRows: j.duplicateRows,
      rejectedRows: j.rejectedRows,
      errorSamples: j.errorSampleJson,
      createdAt: j.createdAt.toISOString(),
    })),
    classificationRules: ruleRows,
    notifications: notifRows,
    notificationChannels: channelRows,
    subscription: subRows[0] || null,
    auditEvents: auditRows,
  };
}
