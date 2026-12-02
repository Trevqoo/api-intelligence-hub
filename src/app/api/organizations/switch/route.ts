import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { sessions } from '@/db/schema';
import { getCurrentSession, recordAuditEvent } from '@/lib/auth/session';

const schema = z.object({
  organizationId: z.string().min(4),
});

export async function POST(req: NextRequest) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid organizationId' }, { status: 400 });
  }

  const membership = ctx.memberships.find((m) => m.organizationId === parsed.data.organizationId);
  if (!membership) {
    return NextResponse.json(
      { error: 'Forbidden: you do not belong to the requested organization.' },
      { status: 403 }
    );
  }

  await db
    .update(sessions)
    .set({ activeOrgId: membership.organizationId })
    .where(eq(sessions.id, ctx.sessionId));

  await recordAuditEvent({
    organizationId: membership.organizationId,
    actorUserId: ctx.user.id,
    action: 'organization.switched',
    targetType: 'organization',
    targetId: membership.organizationId,
  });

  return NextResponse.json({ ok: true, activeOrganizationId: membership.organizationId });
}
