import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { users } from '@/db/schema';
import { getCurrentSession, recordAuditEvent } from '@/lib/auth/session';
import { LOCALE_COOKIE_NAME } from '@/i18n/config';

const schema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  preferredLocale: z.enum(['en', 'fr']).optional(),
  preferredTheme: z.enum(['light', 'dark', 'system']).optional(),
  timezone: z.string().trim().min(2).max(60).optional(),
});

export async function PATCH(req: NextRequest) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid profile update payload' }, { status: 400 });
    }

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (parsed.data.name) updates.name = parsed.data.name;
    if (parsed.data.preferredLocale) updates.preferredLocale = parsed.data.preferredLocale;
    if (parsed.data.preferredTheme) updates.preferredTheme = parsed.data.preferredTheme;
    if (parsed.data.timezone) updates.timezone = parsed.data.timezone;

    await db.update(users).set(updates).where(eq(users.id, ctx.user.id));

    await recordAuditEvent({
      organizationId: ctx.activeOrganization?.id ?? null,
      actorUserId: ctx.user.id,
      action: 'user.profile_updated',
      targetType: 'user',
      targetId: ctx.user.id,
      metadata: parsed.data,
    });

    const res = NextResponse.json({ ok: true, updated: parsed.data });
    if (parsed.data.preferredLocale) {
      res.cookies.set(LOCALE_COOKIE_NAME, parsed.data.preferredLocale, {
        httpOnly: false,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return res;
  } catch {
    return NextResponse.json({ error: 'Unable to update profile' }, { status: 500 });
  }
}
