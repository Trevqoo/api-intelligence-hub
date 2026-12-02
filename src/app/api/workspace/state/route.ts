import { NextRequest, NextResponse } from 'next/server';
import { requireOrgAccess } from '@/lib/auth/session';
import { loadOrganizationWorkspaceState } from '@/lib/workspace/snapshot';

export async function GET(req: NextRequest) {
  const explicitOrgId = req.nextUrl.searchParams.get('orgId');
  const access = await requireOrgAccess('org:read', explicitOrgId);
  if (!access.ok) return access.response;

  const rawRange = req.nextUrl.searchParams.get('range') || '7d';
  const range = (['24h', '7d', '30d', '90d'].includes(rawRange) ? rawRange : '7d') as
    | '24h'
    | '7d'
    | '30d'
    | '90d';

  const state = await loadOrganizationWorkspaceState(access.organizationId, range);
  return NextResponse.json({
    ...state,
    currentUser: access.ctx.user,
    currentRole: access.role,
    memberships: access.ctx.memberships,
  });
}
