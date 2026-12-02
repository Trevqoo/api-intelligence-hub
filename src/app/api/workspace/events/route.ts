import { NextRequest, NextResponse } from 'next/server';
import { and, desc, eq, gte, ilike, or } from 'drizzle-orm';
import { db } from '@/db/client';
import { apiConsumers, apiEvents, sellers } from '@/db/schema';
import { requireOrgAccess } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  const explicitOrgId = req.nextUrl.searchParams.get('orgId');
  const access = await requireOrgAccess('org:read', explicitOrgId);
  if (!access.ok) return access.response;

  const sp = req.nextUrl.searchParams;
  const search = sp.get('q')?.trim() || '';
  const category = sp.get('category') || '';
  const method = sp.get('method') || '';
  const statusGroup = sp.get('statusGroup') || '';
  const sellerId = sp.get('sellerId') || '';
  const page = Math.max(1, Number(sp.get('page') || 1));
  const pageSize = Math.min(100, Math.max(10, Number(sp.get('pageSize') || 25)));

  const conditions = [eq(apiEvents.organizationId, access.organizationId)];
  if (category) conditions.push(eq(apiEvents.operationCategory, category));
  if (method) conditions.push(eq(apiEvents.httpMethod, method.toUpperCase()));
  if (sellerId) conditions.push(eq(apiEvents.sellerId, sellerId));
  if (statusGroup === 'error') conditions.push(gte(apiEvents.httpStatus, 400));
  if (search) {
    conditions.push(
      or(
        ilike(apiEvents.endpointTemplate, `%${search}%`),
        ilike(apiEvents.rawPathRedacted, `%${search}%`),
        ilike(apiEvents.correlationId, `%${search}%`)
      )!
    );
  }

  const [rows, sellerRows, consumerRows] = await Promise.all([
    db
      .select()
      .from(apiEvents)
      .where(and(...conditions))
      .orderBy(desc(apiEvents.occurredAt))
      .limit(500),
    db.select({ id: sellers.id, name: sellers.name }).from(sellers).where(eq(sellers.organizationId, access.organizationId)),
    db
      .select({ id: apiConsumers.id, name: apiConsumers.name })
      .from(apiConsumers)
      .where(eq(apiConsumers.organizationId, access.organizationId)),
  ]);

  const sellerNames = new Map(sellerRows.map((s) => [s.id, s.name]));
  const consumerNames = new Map(consumerRows.map((c) => [c.id, c.name]));

  const total = rows.length;
  const paged = rows.slice((page - 1) * pageSize, page * pageSize).map((e) => ({
    id: e.id,
    occurredAt: e.occurredAt.toISOString(),
    httpMethod: e.httpMethod,
    endpointTemplate: e.endpointTemplate,
    rawPathRedacted: e.rawPathRedacted,
    operationCategory: e.operationCategory,
    classificationConfidence: e.classificationConfidence,
    httpStatus: e.httpStatus,
    responseDurationMs: e.responseDurationMs,
    responseSizeBytes: e.responseSizeBytes,
    sellerId: e.sellerId,
    sellerName: e.sellerId ? sellerNames.get(e.sellerId) ?? null : null,
    apiConsumerId: e.apiConsumerId,
    consumerName: e.apiConsumerId ? consumerNames.get(e.apiConsumerId) ?? null : null,
    environment: e.environment,
    correlationId: e.correlationId,
  }));

  return NextResponse.json({
    events: paged,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
}
