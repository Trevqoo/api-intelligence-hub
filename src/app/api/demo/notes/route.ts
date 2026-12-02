import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createId } from '@/lib/utils';
import { buildDemoSnapshot, getDemoOverlay } from '@/lib/demo/engine';
import { attachDemoCookie, getOrCreateDemoVisitorId } from '@/lib/demo/cookie';

const createSchema = z.object({
  entityType: z.enum(['alert', 'seller']),
  entityId: z.string().min(2),
  content: z.string().trim().min(2).max(2000),
  authorName: z.string().trim().min(2).max(80).optional(),
});

const editSchema = z.object({
  noteId: z.string().min(3),
  content: z.string().trim().min(2).max(2000),
});

export async function POST(req: NextRequest) {
  const { visitorId, isNew } = await getOrCreateDemoVisitorId();
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid note content' }, { status: 400 });
  }

  const overlay = getDemoOverlay(visitorId);
  const now = new Date().toISOString();
  overlay.notes.unshift({
    id: createId('dnote'),
    entityType: parsed.data.entityType,
    entityId: parsed.data.entityId,
    authorName: parsed.data.authorName || 'Demo Visitor (Analyst)',
    content: parsed.data.content,
    createdAt: now,
    updatedAt: now,
    isEdited: false,
  });

  const snapshot = buildDemoSnapshot(visitorId, '7d');
  const res = NextResponse.json(snapshot, { status: 201 });
  attachDemoCookie(res, visitorId, isNew);
  return res;
}

export async function PATCH(req: NextRequest) {
  const { visitorId, isNew } = await getOrCreateDemoVisitorId();
  const body = await req.json().catch(() => null);
  const parsed = editSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid note edit payload' }, { status: 400 });
  }

  const overlay = getDemoOverlay(visitorId);
  const target = overlay.notes.find((n) => n.id === parsed.data.noteId);
  if (target) {
    target.content = parsed.data.content;
    target.updatedAt = new Date().toISOString();
    target.isEdited = true;
  }

  const snapshot = buildDemoSnapshot(visitorId, '7d');
  const res = NextResponse.json(snapshot);
  attachDemoCookie(res, visitorId, isNew);
  return res;
}
