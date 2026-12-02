import type { AppLocale } from '@/i18n/config';

export function formatNum(value: number, locale: string, maxFractionDigits = 0): string {
  return new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-US', {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

export function formatPct(value: number, locale: string, digits = 1): string {
  const formatted = new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-US', {
    minimumFractionDigits: digits > 0 && value % 1 !== 0 ? 1 : 0,
    maximumFractionDigits: digits,
  }).format(value);
  return locale === 'fr' ? `${formatted}\u00A0%` : `${formatted}%`;
}

export function pluralize(
  count: number,
  locale: string,
  en: [string, string],
  fr: [string, string]
): string {
  const pair = locale === 'fr' ? fr : en;
  const word = Math.abs(count) <= 1 ? pair[0] : pair[1];
  return `${formatNum(count, locale)} ${word}`;
}

const BUSINESS_CATEGORIES_FR: Record<string, string> = {
  'City Tours': 'Visites urbaines',
  'Museum Experiences': 'Musées & Expositions',
  'Boat Tours': 'Croisières & Bateaux',
  'Outdoor Adventures': 'Aventures plein air',
  'Cultural Attractions': 'Sites culturels',
  'Guided Experiences': 'Expériences guidées',
  'Event Providers': 'Événements & Spectacles',
  experiences: 'Expériences',
  general: 'Général',
};

export function localizeBusinessCategory(raw: string, locale: string): string {
  if (locale !== 'fr') return raw;
  return BUSINESS_CATEGORIES_FR[raw] || raw;
}

const CLIENT_TYPES: Record<string, { en: string; fr: string }> = {
  marketplace_aggregator: { en: 'Multi-Seller Aggregator (OTA)', fr: 'Agrégateur multi-vendeurs (OTA)' },
  direct_partner: { en: 'Direct Partner Integration', fr: 'Intégration partenaire directe' },
  enterprise_erp: { en: 'Enterprise Ticketing ERP', fr: 'ERP billetterie entreprise' },
  mobile_checkin: { en: 'Mobile Check-In App', fr: 'Application mobile d’accueil' },
  analytics_connector: { en: 'BI Analytics Connector', fr: 'Connecteur analytique BI' },
  webhook_bridge: { en: 'Webhook Relay', fr: 'Relais de webhooks' },
  kiosk_terminal: { en: 'On-Site Kiosk Terminal', fr: 'Borne sur site' },
  legacy_client: { en: 'Legacy Connector', fr: 'Connecteur historique' },
  direct_integration: { en: 'Direct Integration', fr: 'Intégration directe' },
  none: { en: 'No API Client', fr: 'Aucun client API' },
};

export function localizeClientType(raw: string, locale: string): string {
  const match = CLIENT_TYPES[raw];
  if (!match) return raw.replace(/_/g, ' ');
  return locale === 'fr' ? match.fr : match.en;
}

const OPERATION_CATEGORIES_I18N: Record<string, { en: string; fr: string }> = {
  authentication: { en: 'Authentication', fr: 'Authentification' },
  authorization: { en: 'Authorization', fr: 'Autorisation' },
  reservations: { en: 'Reservations', fr: 'Réservations' },
  availability: { en: 'Availability', fr: 'Disponibilités' },
  pricing: { en: 'Pricing', fr: 'Tarification' },
  products: { en: 'Products', fr: 'Produits' },
  inventory: { en: 'Inventory', fr: 'Inventaire' },
  customers: { en: 'Customers', fr: 'Clients' },
  orders: { en: 'Orders', fr: 'Commandes' },
  payments: { en: 'Payments', fr: 'Paiements' },
  webhooks: { en: 'Webhooks', fr: 'Webhooks' },
  configuration: { en: 'Configuration', fr: 'Configuration' },
  data_export: { en: 'Data Export', fr: 'Export de données' },
  unknown: { en: 'Unclassified', fr: 'Non classifié' },
};

export function localizeOperationCategory(raw: string, locale: string): string {
  const match = OPERATION_CATEGORIES_I18N[raw.toLowerCase()];
  if (!match) return raw.replace(/_/g, ' ');
  return locale === 'fr' ? match.fr : match.en;
}

const POLICY_STATUS_I18N: Record<string, { en: string; fr: string }> = {
  draft: { en: 'Draft', fr: 'Brouillon' },
  pending_approval: { en: 'Pending Approval', fr: 'En attente d’approbation' },
  active_local_evaluator: { en: 'Active (Local Evaluator)', fr: 'Active (Évaluateur local)' },
  paused: { en: 'Paused', fr: 'En pause' },
  archived: { en: 'Archived', fr: 'Archivée' },
};

export function localizePolicyStatus(raw: string, locale: string): string {
  const match = POLICY_STATUS_I18N[raw];
  if (!match) return raw.replace(/_/g, ' ');
  return locale === 'fr' ? match.fr : match.en;
}

const RULE_CODE_I18N: Record<string, { en: string; fr: string }> = {
  AUTH_FAILURE_BURST: { en: 'Authentication Failure Burst', fr: 'Pic d’échecs d’authentification' },
  VOLUME_SPIKE_BASELINE: { en: 'Traffic Volume Spike', fr: 'Pic inhabituel de trafic' },
  HIGH_SERVER_ERROR_RATE: { en: 'Elevated Server Errors', fr: 'Hausse des erreurs serveur' },
  LARGE_DATA_EXPORT_VOLUME: { en: 'Large Data Export Volume', fr: 'Volume d’export élevé' },
  QUOTA_EXHAUSTION_RISK: { en: 'Quota Saturation Risk', fr: 'Risque de saturation de quota' },
  LATENCY_DEGRADATION: { en: 'Response Latency Degradation', fr: 'Ralentissement des temps de réponse' },
};

export function localizeRuleCode(code: string, locale: string): string {
  const match = RULE_CODE_I18N[code];
  if (!match) return code.replace(/_/g, ' ');
  return locale === 'fr' ? match.fr : match.en;
}

const SEVERITY_I18N: Record<string, { en: string; fr: string }> = {
  critical: { en: 'Critical', fr: 'Critique' },
  high: { en: 'High', fr: 'Élevée' },
  medium: { en: 'Medium', fr: 'Moyenne' },
  low: { en: 'Low', fr: 'Faible' },
  informational: { en: 'Informational', fr: 'Informatif' },
};

export function localizeSeverity(sev: string, locale: string): string {
  const match = SEVERITY_I18N[sev];
  if (!match) return sev;
  return locale === 'fr' ? match.fr : match.en;
}

const HEALTH_STATUS_I18N: Record<string, { en: string; fr: string }> = {
  healthy: { en: 'Healthy', fr: 'Sain' },
  degraded: { en: 'Needs Attention', fr: 'À surveiller' },
  critical: { en: 'Critical', fr: 'Critique' },
  insufficient_data: { en: 'Insufficient Data', fr: 'Données insuffisantes' },
};

export function localizeHealthStatus(status: string, locale: string): string {
  const match = HEALTH_STATUS_I18N[status];
  if (!match) return status;
  return locale === 'fr' ? match.fr : match.en;
}

const SCENARIO_LABELS: Record<string, { en: string; fr: string }> = {
  normal_operations: { en: 'Normal API Operations', fr: 'Opérations API normales' },
  high_traffic: { en: 'High API Traffic', fr: 'Trafic API élevé' },
  bulk_data_sync: { en: 'Bulk Data Synchronization', fr: 'Synchronisation massive de données' },
  auth_problems: { en: 'Authentication Problems', fr: 'Problèmes d’authentification' },
  rate_limit_simulation: { en: 'Rate Limit Simulation', fr: 'Simulation de limite de débit' },
  seller_investigation: { en: 'Seller Investigation', fr: 'Enquête vendeur ciblée' },
  integration_health_issue: { en: 'Integration Health Issue', fr: 'Incident de santé d’intégration' },
};

export function localizeScenario(id: string | undefined, locale: string): string {
  if (!id) return '';
  const match = SCENARIO_LABELS[id];
  if (!match) return id.replace(/_/g, ' ');
  return locale === 'fr' ? match.fr : match.en;
}

const ALERT_STATUS_I18N: Record<string, { en: string; fr: string }> = {
  open: { en: 'Open', fr: 'Ouverte' },
  acknowledged: { en: 'Acknowledged', fr: 'Prise en compte' },
  investigating: { en: 'Investigating', fr: 'En cours d’enquête' },
  escalated: { en: 'Escalated', fr: 'Escaladée' },
  resolved: { en: 'Resolved', fr: 'Résolue' },
  false_positive: { en: 'False Positive', fr: 'Faux positif' },
};

export function localizeAlertStatus(status: string, locale: string): string {
  const match = ALERT_STATUS_I18N[status];
  if (!match) return status.replace(/_/g, ' ');
  return locale === 'fr' ? match.fr : match.en;
}

export function getAppLocale(raw: string): AppLocale {
  return raw === 'fr' ? 'fr' : 'en';
}
