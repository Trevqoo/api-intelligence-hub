import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { users } from '@/db/schema';
import { getCurrentSession, recordAuditEvent } from '@/lib/auth/session';
import { hashPassword, validatePasswordStrength, verifyPassword } from '@/lib/auth/crypto';

const schema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(10).max(128),
});

export async function POST(req: NextRequest) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid password change payload' }, { status: 400 });
    }

    const strength = validatePasswordStrength(parsed.data.newPassword);
    if (!strength.valid) {
      return NextResponse.json({ error: strength.reason }, { status: 400 });
    }

    const rows = await db.select().from(users).where(eq(users.id, ctx.user.id)).limit(1);
    const user = rows[0];
    if (!user || !verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
    }

    await db
      .update(users)
      .set({ passwordHash: hashPassword(parsed.data.newPassword), updatedAt: new Date() })
      .where(eq(users.id, ctx.user.id));

    await recordAuditEvent({
      organizationId: ctx.activeOrganization?.id ?? null,
      actorUserId: ctx.user.id,
      action: 'user.password_changed',
      targetType: 'user',
      targetId: ctx.user.id,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Unable to update password' }, { status: 500 });
  }
}
