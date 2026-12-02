import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { users, verificationTokens } from '@/db/schema';
import { createId } from '@/lib/utils';
import {
  generateSecureToken,
  hashPassword,
  hashToken,
  validatePasswordStrength,
} from '@/lib/auth/crypto';
import { attachSessionCookie, createSessionRecord, recordAuditEvent } from '@/lib/auth/session';
import { checkRateLimit } from '@/lib/security/rate-limit';

const signUpSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(180),
  password: z.string().min(10).max(128),
  locale: z.enum(['en', 'fr']).optional(),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'local';
  const rl = checkRateLimit(`signup:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many signup attempts. Please wait a moment.' },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = signUpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid registration fields' },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const strength = validatePasswordStrength(parsed.data.password);
    if (!strength.valid) {
      return NextResponse.json({ error: strength.reason }, { status: 400 });
    }

    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      return NextResponse.json(
        { error: 'An account with this email address already exists.' },
        { status: 409 }
      );
    }

    const userId = createId('usr');
    const passwordHash = hashPassword(parsed.data.password);
    const preferredLocale = parsed.data.locale || 'en';

    await db.insert(users).values({
      id: userId,
      email,
      passwordHash,
      name: parsed.data.name,
      preferredLocale,
      preferredTheme: 'light',
      timezone: 'UTC',
    });

    const rawVerifyToken = generateSecureToken(32);
    await db.insert(verificationTokens).values({
      id: createId('ver'),
      userId,
      email,
      tokenHash: hashToken(rawVerifyToken),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const session = await createSessionRecord({
      userId,
      ipAddress: ip,
      userAgent: req.headers.get('user-agent'),
    });

    await recordAuditEvent({
      actorUserId: userId,
      action: 'user.registered',
      targetType: 'user',
      targetId: userId,
      metadata: { email },
      ipAddress: ip,
    });

    const devPreviewUrl = !process.env.SMTP_HOST
      ? `/auth/verify-email?token=${encodeURIComponent(rawVerifyToken)}`
      : undefined;

    const res = NextResponse.json(
      {
        user: {
          id: userId,
          email,
          name: parsed.data.name,
          emailVerifiedAt: null,
          preferredLocale,
        },
        verificationRequired: true,
        devVerificationUrl: devPreviewUrl,
      },
      { status: 201 }
    );
    attachSessionCookie(res, session.rawToken, session.expiresAt);
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to register account' },
      { status: 500 }
    );
  }
}
