import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { db } from '@/db/client';
import {
  auditEvents,
  memberships,
  organizations,
  sessions,
  users,
} from '@/db/schema';
import { createId } from '@/lib/utils';
import { generateSecureToken, hashToken } from './crypto';
import { hasPermission, type AppRole, type Permission } from './rbac';

export const SESSION_COOKIE_NAME = 'aih_session';
const SESSION_TTL_DAYS = 14;

export interface AuthenticatedContext {
  sessionId: string;
  user: {
    id: string;
    email: string;
    name: string;
    emailVerifiedAt: Date | null;
    preferredLocale: string;
    preferredTheme: string;
    timezone: string;
  };
  memberships: Array<{
    membershipId: string;
    organizationId: string;
    organizationName: string;
    organizationSlug: string;
    role: AppRole;
    onboardingCompleted: boolean;
  }>;
  activeOrganization: {
    id: string;
    name: string;
    slug: string;
    role: AppRole;
    onboardingCompleted: boolean;
  } | null;
}

export async function createSessionRecord(params: {
  userId: string;
  activeOrgId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<{ rawToken: string; sessionId: string; expiresAt: Date }> {
  const rawToken = generateSecureToken(32);
  const tokenHash = hashToken(rawToken);
  const sessionId = createId('ses');
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({
    id: sessionId,
    userId: params.userId,
    tokenHash,
    activeOrgId: params.activeOrgId ?? null,
    ipAddress: params.ipAddress ?? null,
    userAgent: params.userAgent ?? null,
    expiresAt,
  });

  return { rawToken, sessionId, expiresAt };
}

export function attachSessionCookie(res: NextResponse, rawToken: string, expiresAt: Date) {
  const isHttpsProd =
    process.env.NODE_ENV === 'production' &&
    Boolean(
      process.env.NEXT_PUBLIC_APP_URL?.startsWith('https://') ||
        process.env.URL?.startsWith('https://') ||
        process.env.NETLIFY === 'true'
    );
  res.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsProd,
    path: '/',
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export async function getSessionByRawToken(rawToken: string): Promise<AuthenticatedContext | null> {
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);
  const now = new Date();

  const sessionRows = await db
    .select({
      sessionId: sessions.id,
      activeOrgId: sessions.activeOrgId,
      userId: users.id,
      email: users.email,
      name: users.name,
      emailVerifiedAt: users.emailVerifiedAt,
      preferredLocale: users.preferredLocale,
      preferredTheme: users.preferredTheme,
      timezone: users.timezone,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash), isNull(sessions.revokedAt), gt(sessions.expiresAt, now)))
    .limit(1);

  const row = sessionRows[0];
  if (!row) return null;

  const memberRows = await db
    .select({
      membershipId: memberships.id,
      organizationId: organizations.id,
      organizationName: organizations.name,
      organizationSlug: organizations.slug,
      role: memberships.role,
      onboardingCompleted: organizations.onboardingCompleted,
    })
    .from(memberships)
    .innerJoin(organizations, eq(memberships.organizationId, organizations.id))
    .where(eq(memberships.userId, row.userId));

  const typedMemberships = memberRows.map((m) => ({
    ...m,
    role: m.role as AppRole,
  }));

  const selected =
    typedMemberships.find((m) => m.organizationId === row.activeOrgId) || typedMemberships[0] || null;

  return {
    sessionId: row.sessionId,
    user: {
      id: row.userId,
      email: row.email,
      name: row.name,
      emailVerifiedAt: row.emailVerifiedAt,
      preferredLocale: row.preferredLocale,
      preferredTheme: row.preferredTheme,
      timezone: row.timezone,
    },
    memberships: typedMemberships,
    activeOrganization: selected
      ? {
          id: selected.organizationId,
          name: selected.organizationName,
          slug: selected.organizationSlug,
          role: selected.role,
          onboardingCompleted: selected.onboardingCompleted,
        }
      : null,
  };
}

export async function getCurrentSession(): Promise<AuthenticatedContext | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;
  return getSessionByRawToken(rawToken);
}

export async function requireOrgAccess(
  permission: Permission,
  explicitOrgId?: string | null
): Promise<
  | { ok: true; ctx: AuthenticatedContext; organizationId: string; role: AppRole }
  | { ok: false; response: NextResponse }
> {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Authentication required' }, { status: 401 }),
    };
  }

  const targetOrgId = explicitOrgId || ctx.activeOrganization?.id;
  if (!targetOrgId) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'No active organization workspace selected' }, { status: 400 }),
    };
  }

  const membership = ctx.memberships.find((m) => m.organizationId === targetOrgId);
  if (!membership) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Forbidden: cross-organization access denied' }, { status: 403 }),
    };
  }

  if (!hasPermission(membership.role, permission)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Forbidden: role ${membership.role} lacks permission ${permission}` },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    ctx,
    organizationId: membership.organizationId,
    role: membership.role,
  };
}

export async function recordAuditEvent(params: {
  organizationId?: string | null;
  actorUserId?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}) {
  try {
    await db.insert(auditEvents).values({
      id: createId('aud'),
      organizationId: params.organizationId ?? null,
      actorUserId: params.actorUserId ?? null,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId ?? null,
      metadataJson: params.metadata ?? {},
      ipAddress: params.ipAddress ?? null,
    });
  } catch {
    // audit logging should never crash primary error responses
  }
}
