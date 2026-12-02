import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { db } from '@/db/client';
import { passwordResetTokens, sessions, users } from '@/db/schema';
import { hashPassword, hashToken, validatePasswordStrength } from '@/lib/auth/crypto';
import { recordAuditEvent } from '@/lib/auth/session';

const schema = z.object({
  token: z.string().min(10),
  password: z.string().min(10).max(128),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid reset token or password.' }, { status: 400 });
    }

    const strength = validatePasswordStrength(parsed.data.password);
    if (!strength.valid) {
      return NextResponse.json({ error: strength.reason }, { status: 400 });
    }

    const now = new Date();
    const tokenHash = hashToken(parsed.data.token);
    const rows = await db
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.tokenHash, tokenHash),
          isNull(passwordResetTokens.usedAt),
          gt(passwordResetTokens.expiresAt, now)
        )
      )
      .limit(1);

    const record = rows[0];
    if (!record) {
      return NextResponse.json({ error: 'Reset link is invalid or expired.' }, { status: 400 });
    }

    const newHash = hashPassword(parsed.data.password);
    await db.update(passwordResetTokens).set({ usedAt: now }).where(eq(passwordResetTokens.id, record.id));
    await db
      .update(users)
      .set({ passwordHash: newHash, updatedAt: now })
      .where(eq(users.id, record.userId));
    // Revoke all existing sessions on password reset
    await db.update(sessions).set({ revokedAt: now }).where(eq(sessions.userId, record.userId));

    await recordAuditEvent({
      actorUserId: record.userId,
      action: 'user.password_reset_completed',
      targetType: 'user',
      targetId: record.userId,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Unable to reset password.' }, { status: 500 });
  }
}
