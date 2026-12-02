import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { classificationRules, dataSources } from '@/db/schema';
import { createId } from '@/lib/utils';
import { generateSecureToken, hashToken } from '@/lib/auth/crypto';
import { recordAuditEvent, requireOrgAccess } from '@/lib/auth/session';
import { OPERATION_CATEGORIES } from '@/lib/classification/classifier';

const createSourceSchema = z.object({
  action: z.literal('create_source'),
  name: z.string().trim().min(2).max(120),
  sourceType: z.enum([
    'webhook',
    'csv_upload',
    'json_upload',
    'jsonl_upload',
    'cloudwatch',
    'gcp_logging',
    'datadog',
    'loki',
    'elastic',
    'opentelemetry',
  ]),
  config: z.record(z.string(), z.unknown()).optional(),
});

const createRuleSchema = z.object({
  action: z.literal('create_rule'),
  name: z.string().trim().min(2).max(100),
  priority: z.number().int().min(1).max(999).default(50),
  methodPattern: z.string().trim().min(1).max(30).default('*'),
  pathPattern: z.string().trim().min(1).max(200),
  category: z.enum(OPERATION_CATEGORIES),
});

const toggleRuleSchema = z.object({
  action: z.literal('toggle_rule'),
  ruleId: z.string().min(3),
  isActive: z.boolean(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body?.action) {
    return NextResponse.json({ error: 'Missing action' }, { status: 400 });
  }

  if (body.action === 'create_source') {
    const access = await requireOrgAccess('ingestion:write', body.orgId);
    if (!access.ok) return access.response;

    const parsed = createSourceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid data source payload' }, { status: 400 });
    }

    const unsupportedTypes = new Set(['cloudwatch', 'gcp_logging', 'datadog', 'loki', 'elastic', 'opentelemetry']);
    const isUnsupported = unsupportedTypes.has(parsed.data.sourceType);
    const id = createId('ds');
    let oneTimeSecret: string | undefined;
    let secretHash: string | null = null;
    let keyPrefix: string | null = null;

    if (parsed.data.sourceType === 'webhook') {
      oneTimeSecret = `aih_wh_${generateSecureToken(24)}`;
      secretHash = hashToken(oneTimeSecret);
      keyPrefix = oneTimeSecret.slice(0, 14);
    }

    await db.insert(dataSources).values({
      id,
      organizationId: access.organizationId,
      name: parsed.data.name,
      sourceType: parsed.data.sourceType,
      status: isUnsupported ? 'unsupported' : parsed.data.sourceType === 'webhook' ? 'connected' : 'needs_configuration',
      configJson: parsed.data.config || {},
      webhookSecretHash: secretHash,
      webhookKeyPrefix: keyPrefix,
    });

    await recordAuditEvent({
      organizationId: access.organizationId,
      actorUserId: access.ctx.user.id,
      action: 'data_source.created',
      targetType: 'data_source',
      targetId: id,
      metadata: { name: parsed.data.name, sourceType: parsed.data.sourceType },
    });

    return NextResponse.json(
      {
        dataSource: {
          id,
          name: parsed.data.name,
          sourceType: parsed.data.sourceType,
          status: isUnsupported ? 'unsupported' : 'connected',
          webhookKeyPrefix: keyPrefix,
        },
        oneTimeWebhookSecret: oneTimeSecret,
      },
      { status: 201 }
    );
  }

  if (body.action === 'create_rule') {
    const access = await requireOrgAccess('classification:manage', body.orgId);
    if (!access.ok) return access.response;

    const parsed = createRuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid classification rule' }, { status: 400 });
    }

    const id = createId('rul');
    await db.insert(classificationRules).values({
      id,
      organizationId: access.organizationId,
      name: parsed.data.name,
      priority: parsed.data.priority,
      methodPattern: parsed.data.methodPattern,
      pathPattern: parsed.data.pathPattern,
      category: parsed.data.category,
      isActive: true,
      createdByUserId: access.ctx.user.id,
    });

    await recordAuditEvent({
      organizationId: access.organizationId,
      actorUserId: access.ctx.user.id,
      action: 'classification_rule.created',
      targetType: 'classification_rule',
      targetId: id,
      metadata: { pathPattern: parsed.data.pathPattern, category: parsed.data.category },
    });

    return NextResponse.json({ ok: true, ruleId: id }, { status: 201 });
  }

  if (body.action === 'toggle_rule') {
    const access = await requireOrgAccess('classification:manage', body.orgId);
    if (!access.ok) return access.response;

    const parsed = toggleRuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid toggle payload' }, { status: 400 });
    }

    await db
      .update(classificationRules)
      .set({ isActive: parsed.data.isActive, updatedAt: new Date() })
      .where(
        and(
          eq(classificationRules.id, parsed.data.ruleId),
          eq(classificationRules.organizationId, access.organizationId)
        )
      );

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}
