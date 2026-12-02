import { describe, it, expect, afterAll } from 'vitest';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { alerts, apiConsumers, apiEvents, organizations, sellers } from '@/db/schema';
import { createId } from '@/lib/utils';
import { ingestRawEventsBatch } from '@/lib/ingestion/pipeline';
import type { RawEventInput } from '@/lib/ingestion/normalizer';

describe('Milestone 5–7 Integration — Real PostgreSQL Ingestion, Deduplication, Seller Attribution & Anomaly Detection', () => {
  const orgId = createId('org');

  afterAll(async () => {
    await db.delete(organizations).where(eq(organizations.id, orgId));
  });

  it('ingests events, redacts secrets, deduplicates, separates consumers from sellers, and triggers alerts', async () => {
    await db.insert(organizations).values({
      id: orgId,
      name: 'Integration Test Booking Co',
      slug: `int-test-${orgId.slice(-5)}`,
    });

    const now = Date.now();
    const rows: RawEventInput[] = Array.from({ length: 28 }, (_, i) => ({
      externalEventId: `evt_int_${i}`,
      timestamp: new Date(now - i * 30_000).toISOString(),
      method: 'GET',
      path: `/v2/sellers/SLR-TEST-1/pricing?api_key=secret_token_${i}`,
      status: i < 16 ? 401 : 200,
      durationMs: 120 + i * 3,
      responseBytes: 3200,
      consumerId: 'ota_shared_client',
      consumerName: 'Shared OTA Client',
      sellerId: 'SLR-TEST-1',
      sellerName: 'Alpine Kayak Tours',
    }));

    const first = await ingestRawEventsBatch({
      organizationId: orgId,
      sourceType: 'json_upload',
      filename: 'test-batch.json',
      rawRows: rows,
    });

    expect(first.acceptedRows).toBe(28);
    expect(first.duplicateRows).toBe(0);
    expect(first.rejectedRows).toBe(0);
    expect(first.anomaliesCreated).toBeGreaterThanOrEqual(1);

    // Re-ingest same batch -> 100% deduplicated
    const second = await ingestRawEventsBatch({
      organizationId: orgId,
      sourceType: 'json_upload',
      filename: 'test-batch-dup.json',
      rawRows: rows,
    });
    expect(second.acceptedRows).toBe(0);
    expect(second.duplicateRows).toBe(28);

    // Verify stored records
    const storedEvents = await db.select().from(apiEvents).where(eq(apiEvents.organizationId, orgId));
    expect(storedEvents).toHaveLength(28);
    expect(storedEvents[0].rawPathRedacted).toContain('api_key=[REDACTED]');
    expect(storedEvents[0].rawPathRedacted).not.toContain('secret_token');

    const storedSellers = await db.select().from(sellers).where(eq(sellers.organizationId, orgId));
    expect(storedSellers).toHaveLength(1);
    expect(storedSellers[0].name).toBe('Alpine Kayak Tours');

    const storedConsumers = await db.select().from(apiConsumers).where(eq(apiConsumers.organizationId, orgId));
    expect(storedConsumers).toHaveLength(1);
    expect(storedConsumers[0].externalConsumerId).toBe('ota_shared_client');

    const storedAlerts = await db.select().from(alerts).where(eq(alerts.organizationId, orgId));
    expect(storedAlerts.some((a) => a.ruleCode === 'AUTH_FAILURE_BURST')).toBe(true);
  });
});
