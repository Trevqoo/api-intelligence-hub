import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { dataSources } from '@/db/schema';
import { hashToken } from '@/lib/auth/crypto';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { ingestRawEventsBatch } from '@/lib/ingestion/pipeline';
import type { RawEventInput } from '@/lib/ingestion/normalizer';

const REPLAY_WINDOW_SECONDS = 300; // ±5 minutes

export async function POST(req: NextRequest) {
  const sourceId = req.headers.get('x-aih-source-id')?.trim();
  const authHeader = req.headers.get('authorization') || '';
  const tsHeader = req.headers.get('x-aih-timestamp');

  if (!sourceId || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json(
      { error: 'Missing required X-AIH-Source-Id or Bearer Authorization header.' },
      { status: 401 }
    );
  }

  const rl = checkRateLimit(`webhook:${sourceId}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Webhook rate limit exceeded.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  // Replay protection when timestamp header is supplied
  if (tsHeader) {
    const tsSec = Number(tsHeader);
    const nowSec = Math.floor(Date.now() / 1000);
    if (!Number.isFinite(tsSec) || Math.abs(nowSec - tsSec) > REPLAY_WINDOW_SECONDS) {
      return NextResponse.json(
        { error: 'Webhook timestamp outside permitted ±300s replay protection window.' },
        { status: 401 }
      );
    }
  }

  const dsRows = await db
    .select()
    .from(dataSources)
    .where(eq(dataSources.id, sourceId))
    .limit(1);

  const source = dsRows[0];
  if (!source || !source.webhookSecretHash) {
    return NextResponse.json({ error: 'Unauthorized webhook data source.' }, { status: 401 });
  }

  const providedSecret = authHeader.slice('Bearer '.length).trim();
  const providedHash = hashToken(providedSecret);
  const expectedBuf = Buffer.from(source.webhookSecretHash, 'hex');
  const providedBuf = Buffer.from(providedHash, 'hex');

  if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
    return NextResponse.json({ error: 'Invalid webhook secret.' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const events: RawEventInput[] = Array.isArray(body)
    ? body
    : Array.isArray(body?.events)
      ? body.events
      : body && typeof body === 'object'
        ? [body]
        : [];

  if (events.length === 0 || events.length > 2000) {
    return NextResponse.json(
      { error: 'Webhook payload must include between 1 and 2000 events.' },
      { status: 400 }
    );
  }

  const result = await ingestRawEventsBatch({
    organizationId: source.organizationId,
    sourceType: 'webhook',
    dataSourceId: source.id,
    rawRows: events,
    runAnomalyScan: true,
  });

  return NextResponse.json({ ok: true, ...result }, { status: 201 });
}
