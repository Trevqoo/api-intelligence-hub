import { NextRequest, NextResponse } from 'next/server';
import { buildDemoSnapshot } from '@/lib/demo/engine';
import { attachDemoCookie, getOrCreateDemoVisitorId } from '@/lib/demo/cookie';

export async function GET(req: NextRequest) {
  const { visitorId, isNew } = await getOrCreateDemoVisitorId();
  const rawRange = req.nextUrl.searchParams.get('range') || '7d';
  const range = (['24h', '7d', '30d', '90d'].includes(rawRange) ? rawRange : '7d') as
    | '24h'
    | '7d'
    | '30d'
    | '90d';

  const snapshot = buildDemoSnapshot(visitorId, range);
  const res = NextResponse.json(snapshot);
  attachDemoCookie(res, visitorId, isNew);
  return res;
}
