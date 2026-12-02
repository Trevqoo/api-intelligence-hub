import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { buildDemoSnapshot, getDemoOverlay } from '@/lib/demo/engine';
import { attachDemoCookie, getOrCreateDemoVisitorId } from '@/lib/demo/cookie';

const schema = z.object({
  alertId: z.string().min(3),
  status: z.enum(['open', 'acknowledged', 'investigating', 'escalated', 'resolved', 'false_positive']).optional(),
  assignee: z.string().max(80).nullable().optional(),
});

export async function POST(req: NextRequest) {
  const { visitorId, isNew } = await getOrCreateDemoVisitorId();
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid demo alert update' }, { status: 400 });
  }

  const overlay = getDemoOverlay(visitorId);
  if (parsed.data.status) {
    overlay.alertStatusOverrides[parsed.data.alertId] = parsed.data.status;
  }
  if (parsed.data.assignee !== undefined) {
    overlay.alertAssignees[parsed.data.alertId] = parsed.data.assignee;
  }

  const snapshot = buildDemoSnapshot(visitorId, '7d');
  const res = NextResponse.json(snapshot);
  attachDemoCookie(res, visitorId, isNew);
  return res;
}
