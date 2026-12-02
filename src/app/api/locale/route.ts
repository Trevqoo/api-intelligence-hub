import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { users } from '@/db/schema';
import { LOCALE_COOKIE_NAME } from '@/i18n/config';
import { getCurrentSession } from '@/lib/auth/session';

const schema = z.object({
  locale: z.enum(['en', 'fr']),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid locale' }, { status: 400 });
    }

    const ctx = await getCurrentSession();
    if (ctx) {
      await db
        .update(users)
        .set({ preferredLocale: parsed.data.locale, updatedAt: new Date() })
        .where(eq(users.id, ctx.user.id));
    }

    const res = NextResponse.json({ ok: true, locale: parsed.data.locale });
    res.cookies.set(LOCALE_COOKIE_NAME, parsed.data.locale, {
      httpOnly: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }
}
