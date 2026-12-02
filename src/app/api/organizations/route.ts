import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import {
  classificationRules,
  memberships,
  notificationChannels,
  organizations,
  sessions,
  subscriptionMetadata,
  users,
} from '@/db/schema';
import { createId, slugify } from '@/lib/utils';
import { getCurrentSession, recordAuditEvent } from '@/lib/auth/session';
import { LOCALE_COOKIE_NAME } from '@/i18n/config';

const createOrgSchema = z.object({
  name: z.string().trim().min(2).max(120),
  industry: z.string().trim().min(2).max(60).optional(),
  objective: z.string().trim().min(2).max(80).optional(),
  timezone: z.string().trim().min(2).max(60).optional(),
  preferredLocale: z.enum(['en', 'fr']).optional(),
  preferredTheme: z.enum(['light', 'dark', 'system']).optional(),
  notificationsEnabled: z.boolean().optional(),
  starterMode: z.enum(['upload_logs', 'webhook', 'authorized_provider', 'starter_sample']).optional(),
});

const DEFAULT_RULES: Array<{ name: string; priority: number; method: string; path: string; category: string }> = [
  { name: 'OAuth / Token Auth', priority: 10, method: '*', path: '/auth|/oauth|/token|/login', category: 'authentication' },
  { name: 'Permissions & Scopes', priority: 20, method: '*', path: '/permissions|/roles|/scopes', category: 'authorization' },
  { name: 'Reservations & Bookings', priority: 30, method: '*', path: '/reservation|/booking', category: 'reservations' },
  { name: 'Availability & Slots', priority: 40, method: '*', path: '/availabilit|/slot|/calendar|/schedule', category: 'availability' },
  { name: 'Pricing & Tariffs', priority: 50, method: '*', path: '/pric|/rate|/tariff|/discount', category: 'pricing' },
  { name: 'Products & Experiences', priority: 60, method: '*', path: '/product|/experience|/tour|/catalog', category: 'products' },
  { name: 'Inventory & Capacity', priority: 70, method: '*', path: '/inventor|/capacit|/stock|/seat', category: 'inventory' },
  { name: 'Customers & Guests', priority: 80, method: '*', path: '/customer|/guest|/participant', category: 'customers' },
  { name: 'Orders & Carts', priority: 90, method: '*', path: '/order|/cart|/checkout', category: 'orders' },
  { name: 'Payments & Refunds', priority: 100, method: '*', path: '/payment|/refund|/invoice|/payout', category: 'payments' },
  { name: 'Webhooks', priority: 110, method: '*', path: '/webhook|/hook|/callback', category: 'webhooks' },
  { name: 'Settings & Configuration', priority: 120, method: '*', path: '/config|/setting|/preference', category: 'configuration' },
  { name: 'Bulk Data Export', priority: 130, method: '*', path: '/export|/bulk|/dump|/report', category: 'data_export' },
];

export async function GET() {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  return NextResponse.json({
    organizations: ctx.memberships,
    activeOrganization: ctx.activeOrganization,
  });
}

export async function POST(req: NextRequest) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createOrgSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid organization payload' },
        { status: 400 }
      );
    }

    const orgId = createId('org');
    const baseSlug = slugify(parsed.data.name);
    const slug = `${baseSlug}-${orgId.slice(-5)}`;

    await db.insert(organizations).values({
      id: orgId,
      name: parsed.data.name,
      slug,
      industry: parsed.data.industry || 'saas',
      objective: parsed.data.objective || 'monitor_api_usage',
      timezone: parsed.data.timezone || 'UTC',
      retentionDays: 90,
      onboardingCompleted: true,
    });

    await db.insert(memberships).values({
      id: createId('mem'),
      userId: ctx.user.id,
      organizationId: orgId,
      role: 'ORG_ADMIN',
    });

    await db.insert(subscriptionMetadata).values({
      id: createId('sub'),
      organizationId: orgId,
      planCode: 'workspace_evaluation',
      planName: 'Workspace Evaluation',
      status: 'active',
      billingProvider: 'unconfigured',
      maxEventsPerMonth: 500_000,
      maxSeats: 15,
      maxDataSources: 10,
      featuresJson: {
        sellerIntelligence: true,
        policySimulation: true,
        aiDeterministicFallback: true,
        auditLogs: true,
      },
    });

    await db.insert(notificationChannels).values({
      id: createId('nch'),
      organizationId: orgId,
      channelType: 'in_app',
      name: 'In-App Workspace Alerts',
      configJson: {},
      isEnabled: parsed.data.notificationsEnabled ?? true,
      throttleMinutes: 15,
    });

    await db.insert(classificationRules).values(
      DEFAULT_RULES.map((r) => ({
        id: createId('rul'),
        organizationId: orgId,
        name: r.name,
        priority: r.priority,
        methodPattern: r.method,
        pathPattern: r.path,
        category: r.category,
        isActive: true,
        createdByUserId: ctx.user.id,
      }))
    );

    await db
      .update(sessions)
      .set({ activeOrgId: orgId })
      .where(eq(sessions.id, ctx.sessionId));

    if (parsed.data.preferredLocale || parsed.data.preferredTheme || parsed.data.timezone) {
      await db
        .update(users)
        .set({
          preferredLocale: parsed.data.preferredLocale || ctx.user.preferredLocale,
          preferredTheme: parsed.data.preferredTheme || ctx.user.preferredTheme,
          timezone: parsed.data.timezone || ctx.user.timezone,
          updatedAt: new Date(),
        })
        .where(eq(users.id, ctx.user.id));
    }

    await recordAuditEvent({
      organizationId: orgId,
      actorUserId: ctx.user.id,
      action: 'organization.created',
      targetType: 'organization',
      targetId: orgId,
      metadata: { name: parsed.data.name, industry: parsed.data.industry, starterMode: parsed.data.starterMode },
    });

    const res = NextResponse.json(
      {
        organization: {
          id: orgId,
          name: parsed.data.name,
          slug,
          role: 'ORG_ADMIN',
        },
        starterMode: parsed.data.starterMode || 'upload_logs',
      },
      { status: 201 }
    );

    if (parsed.data.preferredLocale) {
      res.cookies.set(LOCALE_COOKIE_NAME, parsed.data.preferredLocale, {
        httpOnly: false,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to create organization' },
      { status: 500 }
    );
  }
}
