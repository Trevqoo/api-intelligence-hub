import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createId } from '@/lib/utils';

export const DEMO_COOKIE_NAME = 'aih_demo_visitor';

export async function getOrCreateDemoVisitorId(): Promise<{ visitorId: string; isNew: boolean }> {
  const store = await cookies();
  const existing = store.get(DEMO_COOKIE_NAME)?.value;
  if (existing && existing.startsWith('demo_')) {
    return { visitorId: existing, isNew: false };
  }
  return { visitorId: createId('demo'), isNew: true };
}

export function attachDemoCookie(res: NextResponse, visitorId: string, isNew: boolean) {
  if (isNew) {
    res.cookies.set(DEMO_COOKIE_NAME, visitorId, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
  }
}
