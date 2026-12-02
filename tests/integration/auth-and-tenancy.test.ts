import { describe, it, expect, afterAll } from 'vitest';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { memberships, organizations, users } from '@/db/schema';
import { createId } from '@/lib/utils';
import { hashPassword } from '@/lib/auth/crypto';
import { createSessionRecord, getSessionByRawToken } from '@/lib/auth/session';

describe('Milestone 3 Integration — PostgreSQL Auth & Multi-Tenant Isolation', () => {
  const createdUserIds: string[] = [];
  const createdOrgIds: string[] = [];

  afterAll(async () => {
    for (const orgId of createdOrgIds) {
      await db.delete(organizations).where(eq(organizations.id, orgId));
    }
    for (const userId of createdUserIds) {
      await db.delete(users).where(eq(users.id, userId));
    }
  });

  it('creates isolated tenant workspaces and enforces strict membership boundaries', async () => {
    const userA = createId('usr');
    const userB = createId('usr');
    const orgA = createId('org');
    const orgB = createId('org');
    createdUserIds.push(userA, userB);
    createdOrgIds.push(orgA, orgB);

    await db.insert(users).values([
      {
        id: userA,
        email: `${userA}@tenant-a.test`,
        passwordHash: hashPassword('TenantAPass2026!'),
        name: 'Alice Tenant A',
      },
      {
        id: userB,
        email: `${userB}@tenant-b.test`,
        passwordHash: hashPassword('TenantBPass2026!'),
        name: 'Bob Tenant B',
      },
    ]);

    await db.insert(organizations).values([
      { id: orgA, name: 'Org Alpha', slug: `org-alpha-${orgA.slice(-4)}` },
      { id: orgB, name: 'Org Beta', slug: `org-beta-${orgB.slice(-4)}` },
    ]);

    await db.insert(memberships).values([
      { id: createId('mem'), userId: userA, organizationId: orgA, role: 'ORG_ADMIN' },
      { id: createId('mem'), userId: userB, organizationId: orgB, role: 'ORG_ADMIN' },
    ]);

    const sessA = await createSessionRecord({ userId: userA, activeOrgId: orgA });
    const loadedA = await getSessionByRawToken(sessA.rawToken);

    expect(loadedA).not.toBeNull();
    expect(loadedA?.user.id).toBe(userA);
    expect(loadedA?.activeOrganization?.id).toBe(orgA);
    expect(loadedA?.memberships.some((m) => m.organizationId === orgA)).toBe(true);
    // Strict tenant isolation: User A has zero membership in Org B
    expect(loadedA?.memberships.some((m) => m.organizationId === orgB)).toBe(false);
  });
});
