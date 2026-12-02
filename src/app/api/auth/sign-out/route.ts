import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { sessions } from '@/db/schema';
import { clearSessionCookie, getCurrentSession, recordAuditEvent } from '@/lib/auth/session';

export async function POST() {
  const ctx = await getCurrentSession();
  if (ctx) {
    await db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(eq(sessions.id, ctx.sessionId));

    await recordAuditEvent({
      organizationId: ctx.activeOrganization?.id ?? null,
      actorUserId: ctx.user.id,
      action: 'user.signed_out',
      targetType: 'session',
      targetId: ctx.sessionId,
    });
  }

  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
