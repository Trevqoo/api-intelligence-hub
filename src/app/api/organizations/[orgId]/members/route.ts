import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { invitations, memberships, users } from '@/db/schema';
import { requireOrgAccess, recordAuditEvent } from '@/lib/auth/session';
import { ROLES } from '@/lib/auth/rbac';

const updateRoleSchema = z.object({
  membershipId: z.string().min(4),
  role: z.enum(ROLES),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const access = await requireOrgAccess('org:read', orgId);
  if (!access.ok) return access.response;

  const memberRows = await db
    .select({
      membershipId: memberships.id,
      userId: users.id,
      name: users.name,
      email: users.email,
      role: memberships.role,
      joinedAt: memberships.createdAt,
    })
    .from(memberships)
    .innerJoin(users, eq(memberships.userId, users.id))
    .where(eq(memberships.organizationId, access.organizationId));

  const pendingInvites = await db
    .select({
      id: invitations.id,
      email: invitations.email,
      role: invitations.role,
      status: invitations.status,
      expiresAt: invitations.expiresAt,
      createdAt: invitations.createdAt,
    })
    .from(invitations)
    .where(and(eq(invitations.organizationId, access.organizationId), eq(invitations.status, 'pending')));

  return NextResponse.json({ members: memberRows, invitations: pendingInvites });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const access = await requireOrgAccess('team:manage', orgId);
  if (!access.ok) return access.response;

  const body = await req.json().catch(() => null);
  const parsed = updateRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid role update request' }, { status: 400 });
  }

  await db
    .update(memberships)
    .set({ role: parsed.data.role, updatedAt: new Date() })
    .where(
      and(
        eq(memberships.id, parsed.data.membershipId),
        eq(memberships.organizationId, access.organizationId)
      )
    );

  await recordAuditEvent({
    organizationId: access.organizationId,
    actorUserId: access.ctx.user.id,
    action: 'member.role_updated',
    targetType: 'membership',
    targetId: parsed.data.membershipId,
    metadata: { newRole: parsed.data.role },
  });

  return NextResponse.json({ ok: true });
}
