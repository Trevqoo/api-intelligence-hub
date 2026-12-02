import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { and, eq, lt } from 'drizzle-orm';
import { db } from '@/db/client';
import {
  apiEvents,
  notificationChannels,
  notifications,
  organizations,
} from '@/db/schema';
import { createId } from '@/lib/utils';
import { recordAuditEvent, requireOrgAccess } from '@/lib/auth/session';

const updateOrgSchema = z.object({
  action: z.literal('update_org'),
  name: z.string().trim().min(2).max(120).optional(),
  retentionDays: z.number().int().min(7).max(730).optional(),
  timezone: z.string().trim().min(2).max(60).optional(),
});

const addChannelSchema = z.object({
  action: z.literal('add_channel'),
  channelType: z.enum(['email', 'slack', 'webhook']),
  name: z.string().trim().min(2).max(100),
  target: z.string().trim().min(3).max(200),
  throttleMinutes: z.number().int().min(1).max(1440).default(15),
});

const markNotifReadSchema = z.object({
  action: z.literal('mark_notifications_read'),
});

const purgeRetentionSchema = z.object({
  action: z.literal('purge_expired_events'),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body?.action) {
    return NextResponse.json({ error: 'Missing settings action' }, { status: 400 });
  }

  if (body.action === 'mark_notifications_read') {
    const access = await requireOrgAccess('org:read', body.orgId);
    if (!access.ok) return access.response;
    const parsed = markNotifReadSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });

    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.organizationId, access.organizationId));
    return NextResponse.json({ ok: true });
  }

  if (body.action === 'update_org') {
    const access = await requireOrgAccess('org:manage', body.orgId);
    if (!access.ok) return access.response;
    const parsed = updateOrgSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Invalid organization settings' }, { status: 400 });

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (parsed.data.name) updates.name = parsed.data.name;
    if (parsed.data.retentionDays) updates.retentionDays = parsed.data.retentionDays;
    if (parsed.data.timezone) updates.timezone = parsed.data.timezone;

    await db.update(organizations).set(updates).where(eq(organizations.id, access.organizationId));
    await recordAuditEvent({
      organizationId: access.organizationId,
      actorUserId: access.ctx.user.id,
      action: 'organization.settings_updated',
      targetType: 'organization',
      targetId: access.organizationId,
      metadata: parsed.data,
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === 'add_channel') {
    const access = await requireOrgAccess('org:manage', body.orgId);
    if (!access.ok) return access.response;
    const parsed = addChannelSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Invalid notification channel' }, { status: 400 });

    const id = createId('nch');
    await db.insert(notificationChannels).values({
      id,
      organizationId: access.organizationId,
      channelType: parsed.data.channelType,
      name: parsed.data.name,
      configJson: { targetRedacted: parsed.data.target.slice(0, 6) + '***' },
      isEnabled: true,
      throttleMinutes: parsed.data.throttleMinutes,
    });

    await recordAuditEvent({
      organizationId: access.organizationId,
      actorUserId: access.ctx.user.id,
      action: 'notification_channel.added',
      targetType: 'notification_channel',
      targetId: id,
      metadata: { channelType: parsed.data.channelType, name: parsed.data.name },
    });

    return NextResponse.json({ ok: true, id }, { status: 201 });
  }

  if (body.action === 'purge_expired_events') {
    const access = await requireOrgAccess('org:manage', body.orgId);
    if (!access.ok) return access.response;
    const parsed = purgeRetentionSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Invalid purge request' }, { status: 400 });

    const orgRows = await db
      .select({ retentionDays: organizations.retentionDays })
      .from(organizations)
      .where(eq(organizations.id, access.organizationId))
      .limit(1);
    const days = orgRows[0]?.retentionDays || 90;
    const cutoff = new Date(Date.now() - days * 24 * 3600 * 1000);

    const deleted = await db
      .delete(apiEvents)
      .where(and(eq(apiEvents.organizationId, access.organizationId), lt(apiEvents.occurredAt, cutoff)))
      .returning({ id: apiEvents.id });

    await recordAuditEvent({
      organizationId: access.organizationId,
      actorUserId: access.ctx.user.id,
      action: 'gdpr.retention_purge_executed',
      targetType: 'organization',
      targetId: access.organizationId,
      metadata: { retentionDays: days, deletedEventsCount: deleted.length },
    });

    return NextResponse.json({ ok: true, deletedEventsCount: deleted.length });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}
