import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { and, desc, eq, gte } from 'drizzle-orm';
import { db } from '@/db/client';
import {
  apiConsumers,
  apiEvents,
  policies,
  policySimulations,
  policyVersions,
  sellers,
} from '@/db/schema';
import { createId } from '@/lib/utils';
import { recordAuditEvent, requireOrgAccess } from '@/lib/auth/session';
import { simulatePolicyOnEvents, type PolicySimulationInput } from '@/lib/policies/simulator';
import type { EventMetricRow } from '@/lib/analytics/engine';

const ALL_POLICY_TYPES = [
  'rpm',
  'rph',
  'daily_quota',
  'monthly_quota',
  'endpoint_limit',
  'burst_protection',
  'concurrency',
  'credential_permission',
  'export_restriction',
  'access_scope',
  'exception',
] as const;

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

const createPolicySchema = z.object({
  action: z.literal('create'),
  name: z.string().trim().min(3).max(120),
  description: z.string().max(400).optional(),
  policyType: z.enum(ALL_POLICY_TYPES),
  limitValue: z.number().min(1).max(10_000_000).default(120),
  endpointPattern: z.string().max(160).nullable().optional(),
  targetSellerId: z.string().max(80).nullable().optional(),
  rollbackPlan: z.string().max(400).optional(),
});

const simulateSchema = z.object({
  action: z.literal('simulate'),
  policyId: z.string().nullable().optional(),
  policyType: z.enum(SIM_POLICY_TYPES),
  limitValue: z.number().min(1).max(10_000_000),
  endpointPattern: z.string().max(160).nullable().optional(),
  targetSellerId: z.string().max(80).nullable().optional(),
  windowDays: z.number().int().min(1).max(90).default(7),
});

const approveSchema = z.object({
  action: z.literal('approve'),
  policyId: z.string().min(4),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body?.action) {
    return NextResponse.json({ error: 'Missing policy action' }, { status: 400 });
  }

  if (body.action === 'create') {
    const access = await requireOrgAccess('policies:draft', body.orgId);
    if (!access.ok) return access.response;

    const parsed = createPolicySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid policy fields' }, { status: 400 });
    }

    const policyId = createId('pol');
    const versionId = createId('pver');
    await db.insert(policies).values({
      id: policyId,
      organizationId: access.organizationId,
      name: parsed.data.name,
      description: parsed.data.description || '',
      policyType: parsed.data.policyType,
      scopeType: parsed.data.targetSellerId ? 'seller' : parsed.data.endpointPattern ? 'endpoint' : 'organization',
      targetSellerId: parsed.data.targetSellerId || null,
      endpointPattern: parsed.data.endpointPattern || null,
      status: 'draft',
      activeVersionNumber: 1,
      createdByUserId: access.ctx.user.id,
    });

    await db.insert(policyVersions).values({
      id: versionId,
      organizationId: access.organizationId,
      policyId,
      versionNumber: 1,
      configJson: {
        policyType: parsed.data.policyType,
        limitValue: parsed.data.limitValue,
        endpointPattern: parsed.data.endpointPattern || null,
      },
      approvalStatus: 'draft',
      rollbackPlan: parsed.data.rollbackPlan || 'Pause local policy evaluation and restore previous version.',
      changeSummary: 'Initial draft policy',
      createdByUserId: access.ctx.user.id,
    });

    await recordAuditEvent({
      organizationId: access.organizationId,
      actorUserId: access.ctx.user.id,
      action: 'policy.draft_created',
      targetType: 'policy',
      targetId: policyId,
      metadata: { name: parsed.data.name, policyType: parsed.data.policyType, limitValue: parsed.data.limitValue },
    });

    return NextResponse.json({ ok: true, policyId, versionId }, { status: 201 });
  }

  if (body.action === 'simulate') {
    const access = await requireOrgAccess('policies:simulate', body.orgId);
    if (!access.ok) return access.response;

    const parsed = simulateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid simulation parameters' }, { status: 400 });
    }

    const windowEnd = new Date();
    const windowStart = new Date(windowEnd.getTime() - parsed.data.windowDays * 24 * 3600 * 1000);

    const [evRows, sellerRows, consumerRows] = await Promise.all([
      db
        .select()
        .from(apiEvents)
        .where(and(eq(apiEvents.organizationId, access.organizationId), gte(apiEvents.occurredAt, windowStart)))
        .orderBy(desc(apiEvents.occurredAt))
        .limit(8000),
      db.select({ id: sellers.id, name: sellers.name }).from(sellers).where(eq(sellers.organizationId, access.organizationId)),
      db
        .select({ id: apiConsumers.id, name: apiConsumers.name })
        .from(apiConsumers)
        .where(eq(apiConsumers.organizationId, access.organizationId)),
    ]);

    const sellerNames = new Map(sellerRows.map((s) => [s.id, s.name]));
    const consumerNames = new Map(consumerRows.map((c) => [c.id, c.name]));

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
      sellerName: e.sellerId ? sellerNames.get(e.sellerId) ?? null : null,
      apiConsumerId: e.apiConsumerId,
      consumerName: e.apiConsumerId ? consumerNames.get(e.apiConsumerId) ?? null : null,
    }));

    const simInput: PolicySimulationInput = {
      policyType: parsed.data.policyType,
      limitValue: parsed.data.limitValue,
      endpointPattern: parsed.data.endpointPattern ?? null,
      targetSellerId: parsed.data.targetSellerId ?? null,
    };

    const result = simulatePolicyOnEvents(metricEvents, simInput);
    const simId = createId('sim');

    await db.insert(policySimulations).values({
      id: simId,
      organizationId: access.organizationId,
      policyId: parsed.data.policyId || null,
      windowStart,
      windowEnd,
      configSnapshotJson: simInput as unknown as Record<string, unknown>,
      totalEvaluatedRequests: result.totalEvaluatedRequests,
      exceededRequests: result.exceededRequests,
      affectedConsumersCount: result.affectedConsumersCount,
      affectedSellersCount: result.affectedSellersCount,
      disruptionPct: result.disruptionPct,
      resultsJson: result as unknown as Record<string, unknown>,
      createdByUserId: access.ctx.user.id,
    });

    await recordAuditEvent({
      organizationId: access.organizationId,
      actorUserId: access.ctx.user.id,
      action: 'policy.simulation_executed',
      targetType: 'policy_simulation',
      targetId: simId,
      metadata: {
        policyType: simInput.policyType,
        limitValue: simInput.limitValue,
        exceededRequests: result.exceededRequests,
        disruptionPct: result.disruptionPct,
      },
    });

    return NextResponse.json({ id: simId, result }, { status: 201 });
  }

  if (body.action === 'approve') {
    const access = await requireOrgAccess('policies:approve', body.orgId);
    if (!access.ok) return access.response;

    const parsed = approveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid approval request' }, { status: 400 });
    }

    const now = new Date();
    const updated = await db
      .update(policies)
      .set({ status: 'active_local_evaluator', updatedAt: now })
      .where(and(eq(policies.id, parsed.data.policyId), eq(policies.organizationId, access.organizationId)))
      .returning({ id: policies.id });

    if (updated.length === 0) {
      return NextResponse.json({ error: 'Policy not found' }, { status: 404 });
    }

    await db
      .update(policyVersions)
      .set({ approvalStatus: 'approved', approvedByUserId: access.ctx.user.id, approvedAt: now })
      .where(
        and(
          eq(policyVersions.policyId, parsed.data.policyId),
          eq(policyVersions.organizationId, access.organizationId)
        )
      );

    await recordAuditEvent({
      organizationId: access.organizationId,
      actorUserId: access.ctx.user.id,
      action: 'policy.approved_local_evaluator',
      targetType: 'policy',
      targetId: parsed.data.policyId,
    });

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Unsupported policy action' }, { status: 400 });
}
