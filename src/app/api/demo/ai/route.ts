import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { buildDemoSnapshot } from '@/lib/demo/engine';
import { runAiAssistantQuery } from '@/lib/ai/assistant';
import { attachDemoCookie, getOrCreateDemoVisitorId } from '@/lib/demo/cookie';

const schema = z.object({
  question: z.string().trim().min(2).max(500),
  locale: z.enum(['en', 'fr']).default('en'),
});

export async function POST(req: NextRequest) {
  const { visitorId, isNew } = await getOrCreateDemoVisitorId();
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please provide a question.' }, { status: 400 });
  }

  const snap = buildDemoSnapshot(visitorId, '7d');
  const response = await runAiAssistantQuery({
    question: parsed.data.question,
    locale: parsed.data.locale,
    context: {
      organizationName:
        parsed.data.locale === 'fr'
          ? 'Horizon Expériences (Bac à sable Démo)'
          : 'Horizon Experiences (Demo Sandbox)',
      analytics: snap.analytics,
      sellers: snap.sellers.map((s) => ({
        id: s.id,
        externalSellerId: s.externalSellerId,
        name: s.name,
        status: s.status,
        requests: s.requests,
        successRate: s.successRate,
        quotaUsagePct: s.quotaUsagePct,
        healthScore: s.health.healthScore,
        openAlerts: s.openAlerts,
      })),
      alerts: snap.alerts,
    },
  });

  const res = NextResponse.json(response);
  attachDemoCookie(res, visitorId, isNew);
  return res;
}
