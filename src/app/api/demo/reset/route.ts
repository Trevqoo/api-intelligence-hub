import { NextResponse } from 'next/server';
import { buildDemoSnapshot, resetDemoOverlay } from '@/lib/demo/engine';
import { attachDemoCookie, getOrCreateDemoVisitorId } from '@/lib/demo/cookie';

export async function POST() {
  const { visitorId, isNew } = await getOrCreateDemoVisitorId();
  resetDemoOverlay(visitorId);
  const snapshot = buildDemoSnapshot(visitorId, '7d');
  const res = NextResponse.json(snapshot);
  attachDemoCookie(res, visitorId, isNew);
  return res;
}
