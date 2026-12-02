import { describe, it, expect, afterAll } from 'vitest';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { dataSources, organizations } from '@/db/schema';
import { createId } from '@/lib/utils';
import { generateSecureToken, hashToken } from '@/lib/auth/crypto';
import { ingestRawEventsBatch } from '@/lib/ingestion/pipeline';
import { simulatePolicyOnEvents } from '@/lib/policies/simulator';

describe('Milestone 5 & 8 Integration — Webhook Source Hashing & Historical Policy Simulation', () => {
  const orgId = createId('org');

  afterAll(async () => {
    await db.delete(organizations).where(eq(organizations.id, orgId));
  });

  it('stores only SHA-256 hash for webhook secrets and runs accurate historical simulations', async () => {
    await db.insert(organizations).values({
      id: orgId,
      name: 'Webhook Policy Test Org',
      slug: `wh-pol-${orgId.slice(-5)}`,
    });

    const rawSecret = `aih_wh_${generateSecureToken(24)}`;
    const dsId = createId('ds');
    await db.insert(dataSources).values({
      id: dsId,
      organizationId: orgId,
      name: 'Gateway Webhook',
      sourceType: 'webhook',
      status: 'connected',
      webhookSecretHash: hashToken(rawSecret),
      webhookKeyPrefix: rawSecret.slice(0, 14),
    });

    const stored = await db.select().from(dataSources).where(eq(dataSources.id, dsId)).limit(1);
    expect(stored[0].webhookSecretHash).toBe(hashToken(rawSecret));
    expect(stored[0].webhookSecretHash).not.toBe(rawSecret);

    // Ingest 45 events within a single minute to verify exact RPM simulation counts
    const anchor = Date.UTC(2026, 10, 19, 15, 0, 0);
    const rows = Array.from({ length: 45 }, (_, i) => ({
      externalEventId: `wh_evt_${i}`,
      timestamp: new Date(anchor + i * 1000).toISOString(),
      method: 'GET',
      path: '/v2/sellers/SLR-WH-1/availability',
      status: 200,
      durationMs: 110,
      responseBytes: 4200,
      consumerId: 'wh_client_01',
      sellerId: 'SLR-WH-1',
    }));

    const batch = await ingestRawEventsBatch({
      organizationId: orgId,
      sourceType: 'webhook',
      dataSourceId: dsId,
      rawRows: rows,
      runAnomalyScan: false,
    });
    expect(batch.acceptedRows).toBe(45);

    const sim = simulatePolicyOnEvents(
      rows.map((r, idx) => ({
        id: `e_${idx}`,
        occurredAt: new Date(r.timestamp),
        httpMethod: r.method,
        endpointTemplate: '/v2/sellers/:id/availability',
        operationCategory: 'availability',
        httpStatus: r.status,
        responseDurationMs: r.durationMs,
        responseSizeBytes: r.responseBytes,
        sellerId: r.sellerId,
        apiConsumerId: r.consumerId,
      })),
      { policyType: 'rpm', limitValue: 30, endpointPattern: '/availability' }
    );

    expect(sim.totalEvaluatedRequests).toBe(45);
    expect(sim.exceededRequests).toBe(15);
    expect(sim.disruptionPct).toBeCloseTo(33.33, 1);
  });
});
