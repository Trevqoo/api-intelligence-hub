import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { internalNotes } from '@/db/schema';
import { createId } from '@/lib/utils';
import { recordAuditEvent, requireOrgAccess } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';

const createSchema = z.object({
  entityType: z.enum(['alert', 'seller', 'investigation']),
  entityId: z.string().min(3),
  content: z.string().trim().min(2).max(4000),
});

const editSchema = z.object({
  noteId: z.string().min(3),
  content: z.string().trim().min(2).max(4000),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const access = await requireOrgAccess('notes:write', body?.orgId);
  if (!access.ok) return access.response;

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid note content' }, { status: 400 });
  }

  const noteId = createId('note');
  const now = new Date();
  await db.insert(internalNotes).values({
    id: noteId,
    organizationId: access.organizationId,
    entityType: parsed.data.entityType,
    entityId: parsed.data.entityId,
    sellerId: parsed.data.entityType === 'seller' ? parsed.data.entityId : null,
    alertId: parsed.data.entityType === 'alert' ? parsed.data.entityId : null,
    investigationId: parsed.data.entityType === 'investigation' ? parsed.data.entityId : null,
    authorUserId: access.ctx.user.id,
    content: parsed.data.content,
    createdAt: now,
    updatedAt: now,
  });

  await recordAuditEvent({
    organizationId: access.organizationId,
    actorUserId: access.ctx.user.id,
    action: 'note.created',
    targetType: parsed.data.entityType,
    targetId: parsed.data.entityId,
    metadata: { noteId },
  });

  return NextResponse.json(
    {
      note: {
        id: noteId,
        entityType: parsed.data.entityType,
        entityId: parsed.data.entityId,
        authorUserId: access.ctx.user.id,
        authorName: access.ctx.user.name,
        content: parsed.data.content,
        isEdited: false,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
    },
    { status: 201 }
  );
}

export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const access = await requireOrgAccess('notes:write', body?.orgId);
  if (!access.ok) return access.response;

  const parsed = editSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid note edit payload' }, { status: 400 });
  }

  const rows = await db
    .select()
    .from(internalNotes)
    .where(
      and(eq(internalNotes.id, parsed.data.noteId), eq(internalNotes.organizationId, access.organizationId))
    )
    .limit(1);

  const note = rows[0];
  if (!note) {
    return NextResponse.json({ error: 'Note not found' }, { status: 404 });
  }

  if (note.authorUserId !== access.ctx.user.id && !hasPermission(access.role, 'notes:edit_any')) {
    return NextResponse.json({ error: 'Forbidden: you can only edit your own notes.' }, { status: 403 });
  }

  await db
    .update(internalNotes)
    .set({ content: parsed.data.content, isEdited: true, updatedAt: new Date() })
    .where(eq(internalNotes.id, note.id));

  await recordAuditEvent({
    organizationId: access.organizationId,
    actorUserId: access.ctx.user.id,
    action: 'note.edited',
    targetType: note.entityType,
    targetId: note.entityId,
    metadata: { noteId: note.id },
  });

  return NextResponse.json({ ok: true });
}
