import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { memberships, users } from '@/db/schema';
import { verifyPassword } from '@/lib/auth/crypto';
import { attachSessionCookie, createSessionRecord, recordAuditEvent } from '@/lib/auth/session';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { LOCALE_COOKIE_NAME } from '@/i18n/config';

const signInSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'local';
  const rl = checkRateLimit(`signin:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many sign-in attempts. Please retry shortly.' },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = signInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please provide a valid email and password.' }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase();
    const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const user = rows[0];

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const orgRows = await db
      .select({ organizationId: memberships.organizationId })
      .from(memberships)
      .where(eq(memberships.userId, user.id));

    const activeOrgId = orgRows[0]?.organizationId ?? null;

    const session = await createSessionRecord({
      userId: user.id,
      activeOrgId,
      ipAddress: ip,
      userAgent: req.headers.get('user-agent'),
    });

    await recordAuditEvent({
      organizationId: activeOrgId,
      actorUserId: user.id,
      action: 'user.signed_in',
      targetType: 'session',
      targetId: session.sessionId,
      ipAddress: ip,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        emailVerifiedAt: user.emailVerifiedAt,
        preferredLocale: user.preferredLocale,
      },
      hasOrganization: orgRows.length > 0,
    });
    attachSessionCookie(res, session.rawToken, session.expiresAt);
    res.cookies.set(LOCALE_COOKIE_NAME, user.preferredLocale === 'fr' ? 'fr' : 'en', {
      httpOnly: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Authentication failed' }, { status: 500 });
  }
}
