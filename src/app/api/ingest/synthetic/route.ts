import { NextResponse } from 'next/server';
import { recordAuditEvent, requireOrgAccess } from '@/lib/auth/session';
import { ingestRawEventsBatch } from '@/lib/ingestion/pipeline';
import type { RawEventInput } from '@/lib/ingestion/normalizer';

export async function POST() {
  const access = await requireOrgAccess('ingestion:write');
  if (!access.ok) return access.response;

  const now = Date.now();
  const sellersSample = [
    { id: 'SLR-101', name: 'Harbor Sightseeing Cruises', consumer: 'ota_eu_partner', consumerName: 'EuroPass OTA Partner' },
    { id: 'SLR-102', name: 'Modernist Art Gallery', consumer: 'erp_ticketing_hub', consumerName: 'CulturePass Ticketing ERP' },
    { id: 'SLR-103', name: 'Alpine Ridge Adventures', consumer: 'direct_booking_web', consumerName: 'Alpine Direct Widget' },
    { id: 'SLR-104', name: 'Old Town Culinary Walks', consumer: 'ota_eu_partner', consumerName: 'EuroPass OTA Partner' },
    { id: 'SLR-105', name: 'Coastal Kayak Outfitters', consumer: 'mobile_checkin_app', consumerName: 'Harbor Check-In App' },
  ];

  const endpoints = [
    { method: 'GET', path: '/v2/sellers/{sid}/availability?date=2026-11-25', ms: 135, bytes: 10800 },
    { method: 'POST', path: '/v2/reservations', ms: 215, bytes: 3800 },
    { method: 'GET', path: '/v2/products/{sid}/pricing', ms: 120, bytes: 4900 },
    { method: 'POST', path: '/v2/payments/authorize', ms: 265, bytes: 2100 },
    { method: 'POST', path: '/v2/webhooks/dispatch', ms: 180, bytes: 1700 },
    { method: 'GET', path: '/v2/exports/catalog', ms: 410, bytes: 52000 },
  ];

  const rows: RawEventInput[] = [];
  let seq = 1;

  // Generate 160 clearly labeled starter sample events over the past 5 days
  for (let i = 0; i < 160; i++) {
    const s = sellersSample[i % sellersSample.length];
    const ep = endpoints[i % endpoints.length];
    const offsetMs = (i + 10) * 45 * 60_000;

    rows.push({
      externalEventId: `starter_${seq++}_${s.id}`,
      timestamp: new Date(now - offsetMs).toISOString(),
      method: ep.method,
      path: ep.path.replace('{sid}', s.id),
      status: ep.method === 'POST' ? 201 : 200,
      durationMs: ep.ms + (i % 7) * 18,
      responseBytes: ep.bytes,
      consumerId: s.consumer,
      consumerName: s.consumerName,
      sellerId: s.id,
      sellerName: s.name,
      environment: 'starter-sample',
      correlationId: `corr_starter_${seq}`,
    });
  }

  // Inject realistic verifiable auth-failure burst on SLR-101 (16 HTTP 401/403 events)
  for (let k = 0; k < 16; k++) {
    rows.push({
      externalEventId: `starter_auth_${seq++}`,
      timestamp: new Date(now - k * 2 * 60_000).toISOString(),
      method: 'GET',
      path: '/v2/products/SLR-101/pricing',
      status: k % 3 === 0 ? 403 : 401,
      durationMs: 52 + k * 2,
      responseBytes: 480,
      consumerId: 'ota_eu_partner',
      consumerName: 'EuroPass OTA Partner',
      sellerId: 'SLR-101',
      sellerName: 'Harbor Sightseeing Cruises',
      environment: 'starter-sample',
      correlationId: `corr_auth_${seq}`,
    });
  }

  // Inject realistic availability spike on SLR-104 (36 events in last 4h vs ~8/day baseline)
  for (let k = 0; k < 36; k++) {
    rows.push({
      externalEventId: `starter_spike_${seq++}`,
      timestamp: new Date(now - k * 4 * 60_000).toISOString(),
      method: 'GET',
      path: '/v2/sellers/SLR-104/availability?date=2026-11-26',
      status: 200,
      durationMs: 165 + (k % 5) * 20,
      responseBytes: 12400,
      consumerId: 'ota_eu_partner',
      consumerName: 'EuroPass OTA Partner',
      sellerId: 'SLR-104',
      sellerName: 'Old Town Culinary Walks',
      environment: 'starter-sample',
      correlationId: `corr_spike_${seq}`,
    });
  }

  const result = await ingestRawEventsBatch({
    organizationId: access.organizationId,
    sourceType: 'synthetic_demo',
    filename: 'starter-sample-dataset.json',
    createdByUserId: access.ctx.user.id,
    rawRows: rows,
    runAnomalyScan: true,
  });

  await recordAuditEvent({
    organizationId: access.organizationId,
    actorUserId: access.ctx.user.id,
    action: 'ingestion.starter_sample_loaded',
    targetType: 'ingestion_job',
    targetId: result.jobId,
    metadata: { acceptedRows: result.acceptedRows },
  });

  return NextResponse.json(result, { status: 201 });
}
