import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { DEMO_SCENARIOS, buildDemoSnapshot, getDemoOverlay } from '@/lib/demo/engine';
import { attachDemoCookie, getOrCreateDemoVisitorId } from '@/lib/demo/cookie';

const schema = z.object({
  scenario: z.enum(DEMO_SCENARIOS),
});

export async function POST(req: NextRequest) {
  const { visitorId, isNew } = await getOrCreateDemoVisitorId();
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid scenario' }, { status: 400 });
  }

  const overlay = getDemoOverlay(visitorId);
  overlay.scenario = parsed.data.scenario;

  const snapshot = buildDemoSnapshot(visitorId, '7d');
  const res = NextResponse.json(snapshot);
  attachDemoCookie(res, visitorId, isNew);
  return res;
}
