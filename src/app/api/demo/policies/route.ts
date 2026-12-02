import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createId } from '@/lib/utils';
import { buildDemoSnapshot, getDemoOverlay, runDemoSimulation } from '@/lib/demo/engine';
import { attachDemoCookie, getOrCreateDemoVisitorId } from '@/lib/demo/cookie';

const policyTypes = [
  'rpm',
  'rph',
  'daily_quota',
  'monthly_quota',
  'endpoint_limit',
  'burst_protection',
  'concurrency',
  'export_restriction',
] as const;

const simulateSchema = z.object({
  action: z.literal('simulate'),
  policyType: z.enum(policyTypes),
  limitValue: z.number().min(1).max(1_000_000),
  endpointPattern: z.string().max(120).nullable().optional(),
  targetSellerId: z.string().max(60).nullable().optional(),
});

const createPolicySchema = z.object({
  action: z.literal('create'),
  name: z.string().trim().min(3).max(120),
  description: z.string().max(400).optional(),
  policyType: z.enum(policyTypes),
  limitValue: z.number().min(1).max(1_000_000),
  endpointPattern: z.string().max(120).nullable().optional(),
  targetSellerId: z.string().max(60).nullable().optional(),
  rollbackPlan: z.string().max(400).optional(),
});

export async function POST(req: NextRequest) {
  const { visitorId, isNew } = await getOrCreateDemoVisitorId();
  const body = await req.json().catch(() => null);

  if (body?.action === 'simulate') {
    const parsed = simulateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid simulation parameters' }, { status: 400 });
    }
    const result = runDemoSimulation(visitorId, {
      policyType: parsed.data.policyType,
      limitValue: parsed.data.limitValue,
      endpointPattern: parsed.data.endpointPattern ?? null,
      targetSellerId: parsed.data.targetSellerId ?? null,
    });
    const snapshot = buildDemoSnapshot(visitorId, '7d');
    const res = NextResponse.json({ result, snapshot });
    attachDemoCookie(res, visitorId, isNew);
    return res;
  }

  const parsed = createPolicySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid policy payload' }, { status: 400 });
  }

  const overlay = getDemoOverlay(visitorId);
  overlay.policies.unshift({
    id: createId('dpol'),
    name: parsed.data.name,
    description: parsed.data.description || '',
    policyType: parsed.data.policyType,
    limitValue: parsed.data.limitValue,
    endpointPattern: parsed.data.endpointPattern || null,
    targetSellerId: parsed.data.targetSellerId || null,
    status: 'draft',
    versionNumber: 1,
    rollbackPlan: parsed.data.rollbackPlan || 'Revert to previous draft or pause local evaluation.',
    updatedAt: new Date().toISOString(),
  });

  const snapshot = buildDemoSnapshot(visitorId, '7d');
  const res = NextResponse.json({ snapshot }, { status: 201 });
  attachDemoCookie(res, visitorId, isNew);
  return res;
}
