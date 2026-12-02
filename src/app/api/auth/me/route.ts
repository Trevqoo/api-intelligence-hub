import { NextResponse } from 'next/server';
import { and, desc, eq, gt, isNull } from 'drizzle-orm';
import { db } from '@/db/client';
import { sessions } from '@/db/schema';
import { getCurrentSession } from '@/lib/auth/session';
import { getPermissionsForRole } from '@/lib/auth/rbac';

export async function GET() {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }

  const activeSessions = await db
    .select({
      id: sessions.id,
      ipAddress: sessions.ipAddress,
      userAgent: sessions.userAgent,
      createdAt: sessions.createdAt,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .where(
      and(
        eq(sessions.userId, ctx.user.id),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, new Date())
      )
    )
    .orderBy(desc(sessions.createdAt));

  return NextResponse.json({
    authenticated: true,
    sessionId: ctx.sessionId,
    user: ctx.user,
    memberships: ctx.memberships,
    activeOrganization: ctx.activeOrganization,
    permissions: ctx.activeOrganization ? getPermissionsForRole(ctx.activeOrganization.role) : [],
    activeSessions: activeSessions.map((s) => ({
      ...s,
      isCurrent: s.id === ctx.sessionId,
    })),
  });
}
