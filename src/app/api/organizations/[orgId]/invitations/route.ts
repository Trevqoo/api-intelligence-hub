import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db/client';
import { invitations } from '@/db/schema';
import { createId } from '@/lib/utils';
import { generateSecureToken, hashToken } from '@/lib/auth/crypto';
import { requireOrgAccess, recordAuditEvent } from '@/lib/auth/session';
import { ROLES } from '@/lib/auth/rbac';

const inviteSchema = z.object({
  email: z.string().trim().email(),
  role: z.enum(ROLES),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const access = await requireOrgAccess('team:invite', orgId);
  if (!access.ok) return access.response;

  const body = await req.json().catch(() => null);
  const parsed = inviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid invitation email or role' }, { status: 400 });
  }

  const rawToken = generateSecureToken(24);
  const inviteId = createId('inv');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await db.insert(invitations).values({
    id: inviteId,
    organizationId: access.organizationId,
    email: parsed.data.email.toLowerCase(),
    role: parsed.data.role,
    tokenHash: hashToken(rawToken),
    invitedByUserId: access.ctx.user.id,
    status: 'pending',
    expiresAt,
  });

  await recordAuditEvent({
    organizationId: access.organizationId,
    actorUserId: access.ctx.user.id,
    action: 'team.invitation_created',
    targetType: 'invitation',
    targetId: inviteId,
    metadata: { email: parsed.data.email.toLowerCase(), role: parsed.data.role },
  });

  return NextResponse.json(
    {
      invitation: {
        id: inviteId,
        email: parsed.data.email.toLowerCase(),
        role: parsed.data.role,
        expiresAt,
      },
      inviteToken: !process.env.SMTP_HOST ? rawToken : undefined,
    },
    { status: 201 }
  );
}
