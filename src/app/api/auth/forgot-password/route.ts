import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { passwordResetTokens, users } from '@/db/schema';
import { createId } from '@/lib/utils';
import { generateSecureToken, hashToken } from '@/lib/auth/crypto';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { recordAuditEvent } from '@/lib/auth/session';

const schema = z.object({
  email: z.string().trim().email(),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'local';
  const rl = checkRateLimit(`forgot:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please provide a valid email address.' }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase();
    const found = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const user = found[0];

    let devResetUrl: string | undefined;

    if (user) {
      const rawToken = generateSecureToken(32);
      await db.insert(passwordResetTokens).values({
        id: createId('rst'),
        userId: user.id,
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      });

      await recordAuditEvent({
        actorUserId: user.id,
        action: 'user.password_reset_requested',
        targetType: 'user',
        targetId: user.id,
        ipAddress: ip,
      });

      if (!process.env.SMTP_HOST) {
        devResetUrl = `/auth/reset-password?token=${encodeURIComponent(rawToken)}`;
      }
    }

    return NextResponse.json({
      ok: true,
      devResetUrl,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to process password reset request.' }, { status: 500 });
  }
}
