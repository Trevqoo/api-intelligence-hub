export const OPERATION_CATEGORIES = [
  'authentication',
  'authorization',
  'reservations',
  'availability',
  'pricing',
  'products',
  'inventory',
  'customers',
  'orders',
  'payments',
  'webhooks',
  'configuration',
  'data_export',
  'unknown',
] as const;

export type OperationCategory = (typeof OPERATION_CATEGORIES)[number];

export interface ClassificationRuleInput {
  id?: string;
  name: string;
  priority: number;
  methodPattern: string;
  pathPattern: string;
  category: string;
  isActive: boolean;
}

export const BUILTIN_CLASSIFICATION_RULES: ClassificationRuleInput[] = [
  { name: 'Authentication', priority: 10, methodPattern: '*', pathPattern: '/auth|/oauth|/token|/login|/session', category: 'authentication', isActive: true },
  { name: 'Authorization', priority: 20, methodPattern: '*', pathPattern: '/permission|/role|/scope|/acl', category: 'authorization', isActive: true },
  { name: 'Reservations', priority: 30, methodPattern: '*', pathPattern: '/reservation|/booking|/ticket', category: 'reservations', isActive: true },
  { name: 'Availability', priority: 40, methodPattern: '*', pathPattern: '/availabilit|/slot|/calendar|/schedule|/timeslot', category: 'availability', isActive: true },
  { name: 'Pricing', priority: 50, methodPattern: '*', pathPattern: '/pric|/rate|/tariff|/discount|/voucher', category: 'pricing', isActive: true },
  { name: 'Products', priority: 60, methodPattern: '*', pathPattern: '/product|/experience|/tour|/catalog|/activity', category: 'products', isActive: true },
  { name: 'Inventory', priority: 70, methodPattern: '*', pathPattern: '/inventor|/capacit|/stock|/seat|/allocation', category: 'inventory', isActive: true },
  { name: 'Customers', priority: 80, methodPattern: '*', pathPattern: '/customer|/guest|/participant|/attendee', category: 'customers', isActive: true },
  { name: 'Orders', priority: 90, methodPattern: '*', pathPattern: '/order|/cart|/checkout', category: 'orders', isActive: true },
  { name: 'Payments', priority: 100, methodPattern: '*', pathPattern: '/payment|/refund|/invoice|/payout|/billing', category: 'payments', isActive: true },
  { name: 'Webhooks', priority: 110, methodPattern: '*', pathPattern: '/webhook|/hook|/callback', category: 'webhooks', isActive: true },
  { name: 'Configuration', priority: 120, methodPattern: '*', pathPattern: '/config|/setting|/preference|/metadata', category: 'configuration', isActive: true },
  { name: 'Data Export', priority: 130, methodPattern: '*', pathPattern: '/export|/bulk|/dump|/batch-download|/report', category: 'data_export', isActive: true },
];

export function normalizeEndpointTemplate(rawPath: string): string {
  const withoutQuery = rawPath.split('?')[0]?.split('#')[0] || '/';
  const cleaned = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  const segments = cleaned.split('/').map((seg) => {
    if (!seg) return '';
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(seg)) {
      return ':uuid';
    }
    if (/^(slr|bkg|ord|usr|cus|prd|inv|evt|int)[-_][a-z0-9-]+$/i.test(seg)) {
      return ':id';
    }
    if (/^\d{2,}$/.test(seg)) {
      return ':id';
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(seg)) {
      return ':date';
    }
    return seg;
  });

  const result = segments.join('/').replace(/\/{2,}/g, '/');
  return result || '/';
}

export function classifyApiEvent(params: {
  httpMethod: string;
  endpointTemplate: string;
  customRules?: ClassificationRuleInput[];
}): { category: OperationCategory; confidence: 'deterministic' | 'unclassified'; matchedRule?: string } {
  const method = params.httpMethod.toUpperCase();
  const pathLower = params.endpointTemplate.toLowerCase();

  const rules = (
    params.customRules && params.customRules.length > 0
      ? params.customRules
      : BUILTIN_CLASSIFICATION_RULES
  )
    .filter((r) => r.isActive)
    .sort((a, b) => a.priority - b.priority);

  for (const rule of rules) {
    const methodMatch =
      rule.methodPattern === '*' ||
      rule.methodPattern
        .toUpperCase()
        .split(',')
        .map((m) => m.trim())
        .includes(method);

    if (!methodMatch) continue;

    try {
      const regex = new RegExp(rule.pathPattern, 'i');
      if (regex.test(pathLower)) {
        const validCat = OPERATION_CATEGORIES.includes(rule.category as OperationCategory)
          ? (rule.category as OperationCategory)
          : 'unknown';
        return {
          category: validCat,
          confidence: validCat === 'unknown' ? 'unclassified' : 'deterministic',
          matchedRule: rule.name,
        };
      }
    } catch {
      if (pathLower.includes(rule.pathPattern.toLowerCase())) {
        return {
          category: (rule.category as OperationCategory) || 'unknown',
          confidence: 'deterministic',
          matchedRule: rule.name,
        };
      }
    }
  }

  return { category: 'unknown', confidence: 'unclassified' };
}
