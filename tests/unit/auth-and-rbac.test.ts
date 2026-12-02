import { describe, it, expect } from 'vitest';
import {
  hashPassword,
  verifyPassword,
  generateSecureToken,
  hashToken,
  validatePasswordStrength,
} from '@/lib/auth/crypto';
import { hasPermission } from '@/lib/auth/rbac';

describe('Auth Crypto & RBAC Unit Tests', () => {
  it('hashes passwords with unique salts and verifies accurately', () => {
    const h1 = hashPassword('EnterprisePass2026!');
    const h2 = hashPassword('EnterprisePass2026!');
    expect(h1).not.toBe(h2);
    expect(verifyPassword('EnterprisePass2026!', h1)).toBe(true);
    expect(verifyPassword('WrongPassword2026!', h1)).toBe(false);
    expect(verifyPassword('EnterprisePass2026!', 'corrupted')).toBe(false);
  });

  it('enforces strong password rules', () => {
    expect(validatePasswordStrength('short1A').valid).toBe(false);
    expect(validatePasswordStrength('alllowercase123').valid).toBe(false);
    expect(validatePasswordStrength('NoNumbersHereAtAll').valid).toBe(false);
    expect(validatePasswordStrength('ValidPassword2026').valid).toBe(true);
  });

  it('produces deterministic SHA-256 hashes for opaque tokens', () => {
    const raw = generateSecureToken(32);
    expect(raw.length).toBeGreaterThan(30);
    expect(hashToken(raw)).toBe(hashToken(raw));
    expect(hashToken(raw)).not.toBe(raw);
  });

  it('enforces least-privilege RBAC across all 5 roles', () => {
    expect(hasPermission('ORG_ADMIN', 'policies:approve')).toBe(true);
    expect(hasPermission('ORG_ADMIN', 'team:manage')).toBe(true);

    expect(hasPermission('SECURITY_ANALYST', 'alerts:scan')).toBe(true);
    expect(hasPermission('SECURITY_ANALYST', 'policies:approve')).toBe(false);
    expect(hasPermission('SECURITY_ANALYST', 'team:manage')).toBe(false);

    expect(hasPermission('TECHNICAL_ANALYST', 'ingestion:write')).toBe(true);
    expect(hasPermission('TECHNICAL_ANALYST', 'policies:approve')).toBe(false);

    expect(hasPermission('CUSTOMER_SUCCESS', 'sellers:read')).toBe(true);
    expect(hasPermission('CUSTOMER_SUCCESS', 'notes:write')).toBe(true);
    expect(hasPermission('CUSTOMER_SUCCESS', 'ingestion:write')).toBe(false);

    expect(hasPermission('READ_ONLY_VIEWER', 'sellers:read')).toBe(true);
    expect(hasPermission('READ_ONLY_VIEWER', 'notes:write')).toBe(false);
    expect(hasPermission('READ_ONLY_VIEWER', 'alerts:triage')).toBe(false);
  });
});
