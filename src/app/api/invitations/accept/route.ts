import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { and, eq, gt } from 'drizzle-orm';
import { db } from '@/db/client';
import { invitations, memberships, sessions } from '@/db/schema';
import { createId } from '@/lib/utils';
import { hashToken } from '@/lib/auth/crypto';
import { getCurrentSession, recordAuditEvent } from '@/lib/auth/session';

const schema = z.object({
  token: z.string().min(10),
});

export async function POST(req: NextRequest) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ error: 'Sign in required to accept an invitation' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid invitation token' }, { status: 400 });
  }

  const now = new Date();
  const rows = await db
    .select()
    .from(invitations)
    .where(
      and(
        eq(invitations.tokenHash, hashToken(parsed.data.token)),
        eq(invitations.status, 'pending'),
        gt(invitations.expiresAt, now)
      )
    )
    .limit(1);

  const invite = rows[0];
  if (!invite) {
    return NextResponse.json({ error: 'Invitation is invalid or expired' }, { status: 404 });
  }

  if (invite.email.toLowerCase() !== ctx.user.email.toLowerCase()) {
    return NextResponse.json(
      { error: 'This invitation was issued to a different email address.' },
      { status: 403 }
    );
  }

  await db
    .insert(memberships)
    .values({
      id: createId('mem'),
      userId: ctx.user.id,
      organizationId: invite.organizationId,
      role: invite.role,
    })
    .onConflictDoNothing();

  await db
    .update(invitations)
    .set({ status: 'accepted', acceptedAt: now })
    .where(eq(invitations.id, invite.id));

  await db
    .update(sessions)
    .set({ activeOrgId: invite.organizationId })
    .where(eq(sessions.id, ctx.sessionId));

  await recordAuditEvent({
    organizationId: invite.organizationId,
    actorUserId: ctx.user.id,
    action: 'team.invitation_accepted',
    targetType: 'invitation',
    targetId: invite.id,
  });

  return NextResponse.json({ ok: true, organizationId: invite.organizationId, role: invite.role });
}
