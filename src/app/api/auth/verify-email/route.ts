import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { db } from '@/db/client';
import { users, verificationTokens } from '@/db/schema';
import { hashToken } from '@/lib/auth/crypto';
import { recordAuditEvent } from '@/lib/auth/session';

const schema = z.object({
  token: z.string().min(10),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid verification token.' }, { status: 400 });
    }

    const tokenHash = hashToken(parsed.data.token);
    const now = new Date();
    const rows = await db
      .select()
      .from(verificationTokens)
      .where(
        and(
          eq(verificationTokens.tokenHash, tokenHash),
          isNull(verificationTokens.usedAt),
          gt(verificationTokens.expiresAt, now)
        )
      )
      .limit(1);

    const record = rows[0];
    if (!record) {
      return NextResponse.json({ error: 'Verification link is invalid or expired.' }, { status: 400 });
    }

    await db.update(verificationTokens).set({ usedAt: now }).where(eq(verificationTokens.id, record.id));
    await db
      .update(users)
      .set({ emailVerifiedAt: now, updatedAt: now })
      .where(eq(users.id, record.userId));

    await recordAuditEvent({
      actorUserId: record.userId,
      action: 'user.email_verified',
      targetType: 'user',
      targetId: record.userId,
    });

    return NextResponse.json({ ok: true, verifiedAt: now.toISOString() });
  } catch {
    return NextResponse.json({ error: 'Unable to verify email.' }, { status: 500 });
  }
}
