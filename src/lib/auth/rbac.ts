export const ROLES = [
  'ORG_ADMIN',
  'SECURITY_ANALYST',
  'TECHNICAL_ANALYST',
  'CUSTOMER_SUCCESS',
  'READ_ONLY_VIEWER',
] as const;

export type AppRole = (typeof ROLES)[number];

export type Permission =
  | 'org:read'
  | 'org:manage'
  | 'team:invite'
  | 'team:manage'
  | 'audit:read'
  | 'ingestion:write'
  | 'classification:manage'
  | 'sellers:read'
  | 'sellers:manage'
  | 'alerts:read'
  | 'alerts:triage'
  | 'alerts:scan'
  | 'notes:write'
  | 'notes:edit_any'
  | 'policies:read'
  | 'policies:draft'
  | 'policies:simulate'
  | 'policies:approve'
  | 'ai:query'
  | 'reports:export';

const ALL_PERMISSIONS: Permission[] = [
  'org:read',
  'org:manage',
  'team:invite',
  'team:manage',
  'audit:read',
  'ingestion:write',
  'classification:manage',
  'sellers:read',
  'sellers:manage',
  'alerts:read',
  'alerts:triage',
  'alerts:scan',
  'notes:write',
  'notes:edit_any',
  'policies:read',
  'policies:draft',
  'policies:simulate',
  'policies:approve',
  'ai:query',
  'reports:export',
];

const ROLE_PERMISSIONS: Record<AppRole, ReadonlySet<Permission>> = {
  ORG_ADMIN: new Set(ALL_PERMISSIONS),
  SECURITY_ANALYST: new Set<Permission>([
    'org:read',
    'audit:read',
    'sellers:read',
    'alerts:read',
    'alerts:triage',
    'alerts:scan',
    'notes:write',
    'policies:read',
    'policies:draft',
    'policies:simulate',
    'ai:query',
    'reports:export',
  ]),
  TECHNICAL_ANALYST: new Set<Permission>([
    'org:read',
    'ingestion:write',
    'classification:manage',
    'sellers:read',
    'sellers:manage',
    'alerts:read',
    'alerts:triage',
    'alerts:scan',
    'notes:write',
    'policies:read',
    'policies:draft',
    'policies:simulate',
    'ai:query',
    'reports:export',
  ]),
  CUSTOMER_SUCCESS: new Set<Permission>([
    'org:read',
    'sellers:read',
    'alerts:read',
    'alerts:triage',
    'notes:write',
    'policies:read',
    'ai:query',
    'reports:export',
  ]),
  READ_ONLY_VIEWER: new Set<Permission>([
    'org:read',
    'sellers:read',
    'alerts:read',
    'policies:read',
    'reports:export',
  ]),
};

export function hasPermission(role: string, permission: Permission): boolean {
  const perms = ROLE_PERMISSIONS[role as AppRole];
  if (!perms) return false;
  return perms.has(permission);
}

export function getPermissionsForRole(role: string): Permission[] {
  const perms = ROLE_PERMISSIONS[role as AppRole];
  return perms ? Array.from(perms) : [];
}
