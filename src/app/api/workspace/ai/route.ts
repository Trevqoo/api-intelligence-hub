import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db/client';
import { aiInsights } from '@/db/schema';
import { createId } from '@/lib/utils';
import { recordAuditEvent, requireOrgAccess } from '@/lib/auth/session';
import { loadOrganizationWorkspaceState } from '@/lib/workspace/snapshot';
import { runAiAssistantQuery } from '@/lib/ai/assistant';

const schema = z.object({
  question: z.string().trim().min(2).max(500),
  locale: z.enum(['en', 'fr']).default('en'),
  orgId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid AI assistant query' }, { status: 400 });
  }

  const access = await requireOrgAccess('ai:query', parsed.data.orgId);
  if (!access.ok) return access.response;

  const state = await loadOrganizationWorkspaceState(access.organizationId, '7d');
  const response = await runAiAssistantQuery({
    question: parsed.data.question,
    locale: parsed.data.locale,
    context: {
      organizationName: state.organization?.name || 'Organization Workspace',
      analytics: state.analytics,
      sellers: state.sellers.map((s) => ({
        id: s.id,
        externalSellerId: s.externalSellerId,
        name: s.name,
        status: s.status,
        requests: s.requests,
        successRate: s.successRate,
        quotaUsagePct: s.quotaUsagePct,
        healthScore: s.health.healthScore,
        openAlerts: s.openAlerts,
      })),
      alerts: state.alerts,
    },
  });

  const insightId = createId('ai');
  await db.insert(aiInsights).values({
    id: insightId,
    organizationId: access.organizationId,
    locale: response.locale,
    provider: response.provider,
    modelName: response.modelName,
    promptSummary: parsed.data.question.slice(0, 200),
    responseJson: response as unknown as Record<string, unknown>,
    evidenceRefsJson: response.evidence as unknown as Record<string, unknown>[],
    createdByUserId: access.ctx.user.id,
  });

  await recordAuditEvent({
    organizationId: access.organizationId,
    actorUserId: access.ctx.user.id,
    action: 'ai.query_executed',
    targetType: 'ai_insight',
    targetId: insightId,
    metadata: { provider: response.provider, locale: response.locale },
  });

  return NextResponse.json({ id: insightId, ...response });
}
