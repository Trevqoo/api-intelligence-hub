import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { alerts } from '@/db/schema';
import { recordAuditEvent, requireOrgAccess } from '@/lib/auth/session';
import { runOrganizationAnomalyScan } from '@/lib/ingestion/pipeline';

const updateSchema = z.object({
  alertId: z.string().min(4),
  status: z.enum(['open', 'acknowledged', 'investigating', 'escalated', 'resolved', 'false_positive']).optional(),
  assignedToUserId: z.string().nullable().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const access = await requireOrgAccess('alerts:scan', body?.orgId);
  if (!access.ok) return access.response;

  const created = await runOrganizationAnomalyScan(access.organizationId);
  await recordAuditEvent({
    organizationId: access.organizationId,
    actorUserId: access.ctx.user.id,
    action: 'anomaly.scan_executed',
    targetType: 'organization',
    targetId: access.organizationId,
    metadata: { alertsCreated: created },
  });

  return NextResponse.json({ ok: true, alertsCreated: created });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const access = await requireOrgAccess('alerts:triage', body?.orgId);
  if (!access.ok) return access.response;

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid alert update payload' }, { status: 400 });
  }

  const now = new Date();
  const updates: Record<string, unknown> = { updatedAt: now };
  if (parsed.data.status) {
    updates.status = parsed.data.status;
    if (parsed.data.status === 'acknowledged') updates.acknowledgedAt = now;
    if (parsed.data.status === 'resolved' || parsed.data.status === 'false_positive') {
      updates.resolvedAt = now;
    }
  }
  if (parsed.data.assignedToUserId !== undefined) {
    updates.assignedToUserId = parsed.data.assignedToUserId;
  }

  const updated = await db
    .update(alerts)
    .set(updates)
    .where(and(eq(alerts.id, parsed.data.alertId), eq(alerts.organizationId, access.organizationId)))
    .returning({ id: alerts.id, status: alerts.status });

  if (updated.length === 0) {
    return NextResponse.json({ error: 'Alert not found in active organization' }, { status: 404 });
  }

  await recordAuditEvent({
    organizationId: access.organizationId,
    actorUserId: access.ctx.user.id,
    action: 'alert.updated',
    targetType: 'alert',
    targetId: parsed.data.alertId,
    metadata: { status: parsed.data.status, assignedToUserId: parsed.data.assignedToUserId },
  });

  return NextResponse.json({ ok: true, alert: updated[0] });
}
