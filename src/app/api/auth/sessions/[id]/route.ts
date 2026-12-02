import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { sessions } from '@/db/schema';
import { getCurrentSession, recordAuditEvent } from '@/lib/auth/session';

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { id } = await context.params;
  await db
    .update(sessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(sessions.id, id), eq(sessions.userId, ctx.user.id)));

  await recordAuditEvent({
    organizationId: ctx.activeOrganization?.id ?? null,
    actorUserId: ctx.user.id,
    action: 'session.revoked',
    targetType: 'session',
    targetId: id,
  });

  return NextResponse.json({ ok: true });
}
