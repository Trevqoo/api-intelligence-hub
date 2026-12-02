import {
  computeDashboardAnalytics,
  computeHealthScore,
  deriveSellerStatus,
  type DashboardAnalyticsPayload,
  type EventMetricRow,
  type HealthScoreResult,
} from '@/lib/analytics/engine';
import { detectAnomaliesFromEvents } from '@/lib/anomaly/detector';
import { simulatePolicyOnEvents, type PolicySimulationInput, type PolicySimulationResult } from '@/lib/policies/simulator';

export const DEMO_SCENARIOS = [
  'normal_operations',
  'high_traffic',
  'bulk_data_sync',
  'auth_problems',
  'rate_limit_simulation',
  'seller_investigation',
  'integration_health_issue',
] as const;

export type DemoScenarioId = (typeof DEMO_SCENARIOS)[number];

export interface DemoSellerSeed {
  id: string;
  externalSellerId: string;
  name: string;
  businessCategory: string;
  region: string;
  apiClientType: string;
  apiVersion: string;
  dailyQuota: number;
  monthlyQuota: number;
  baseStatus?: string;
  telemetryAvailable: boolean;
  hasCredentials: boolean;
  integrationsCount: number;
  consumerIds: string[];
  baseWeight: number;
}

export interface DemoConsumerSeed {
  id: string;
  externalConsumerId: string;
  name: string;
  clientType: string;
  apiVersion: string;
  rpmLimit: number;
  dailyQuota: number;
  isMultiSeller: boolean;
}

// 14 distinct fictional API consumers (including multi-seller OTA aggregators)
export const DEMO_CONSUMERS: DemoConsumerSeed[] = [
  { id: 'dc_ota_euro', externalConsumerId: 'ota_europass_sync', name: 'EuroPass OTA Aggregator', clientType: 'marketplace_aggregator', apiVersion: 'v2', rpmLimit: 180, dailyQuota: 4500, isMultiSeller: true },
  { id: 'dc_ota_nordic', externalConsumerId: 'ota_nordic_channel', name: 'Nordic Pass Aggregator', clientType: 'marketplace_aggregator', apiVersion: 'v2', rpmLimit: 120, dailyQuota: 3200, isMultiSeller: true },
  { id: 'dc_ota_global', externalConsumerId: 'ota_globaltours_hub', name: 'GlobalTours Channel Hub', clientType: 'marketplace_aggregator', apiVersion: 'v2', rpmLimit: 240, dailyQuota: 5000, isMultiSeller: true },
  { id: 'dc_pos_riviera', externalConsumerId: 'pos_riviera_dock', name: 'Riviera Dockside POS', clientType: 'direct_partner', apiVersion: 'v2', rpmLimit: 100, dailyQuota: 2200, isMultiSeller: false },
  { id: 'dc_web_alpine', externalConsumerId: 'web_alpine_widget', name: 'Alpine Booking Widget', clientType: 'direct_partner', apiVersion: 'v2', rpmLimit: 90, dailyQuota: 1800, isMultiSeller: false },
  { id: 'dc_erp_museum', externalConsumerId: 'erp_culture_bridge', name: 'CulturePass Ticketing ERP', clientType: 'enterprise_erp', apiVersion: 'v2', rpmLimit: 150, dailyQuota: 3800, isMultiSeller: true },
  { id: 'dc_mobile_harbor', externalConsumerId: 'mob_harbor_scanner', name: 'Harbor Gate Check-In App', clientType: 'mobile_checkin', apiVersion: 'v2', rpmLimit: 80, dailyQuota: 1500, isMultiSeller: false },
  { id: 'dc_bi_exports', externalConsumerId: 'bi_partner_sync', name: 'Partner BI Data Sync', clientType: 'analytics_connector', apiVersion: 'v1.8', rpmLimit: 60, dailyQuota: 1400, isMultiSeller: true },
  { id: 'dc_direct_paris', externalConsumerId: 'dir_seine_walks', name: 'Seine Quarter Direct API', clientType: 'direct_partner', apiVersion: 'v2', rpmLimit: 80, dailyQuota: 1600, isMultiSeller: false },
  { id: 'dc_direct_barca', externalConsumerId: 'dir_catalonia_pass', name: 'Catalonia Direct Engine', clientType: 'direct_partner', apiVersion: 'v2', rpmLimit: 100, dailyQuota: 2000, isMultiSeller: false },
  { id: 'dc_webhook_relay', externalConsumerId: 'wh_partner_relay', name: 'Partner Webhook Relay', clientType: 'webhook_bridge', apiVersion: 'v2', rpmLimit: 120, dailyQuota: 2500, isMultiSeller: true },
  { id: 'dc_kiosk_rome', externalConsumerId: 'ksk_heritage_rome', name: 'Heritage Kiosk Network', clientType: 'kiosk_terminal', apiVersion: 'v1.9', rpmLimit: 70, dailyQuota: 1200, isMultiSeller: false },
  { id: 'dc_hotel_concierge', externalConsumerId: 'cnc_grand_hotels', name: 'Grand Hotels Concierge API', clientType: 'marketplace_aggregator', apiVersion: 'v2', rpmLimit: 110, dailyQuota: 2400, isMultiSeller: true },
  { id: 'dc_legacy_v1', externalConsumerId: 'leg_events_bridge', name: 'Legacy Events Bridge', clientType: 'legacy_client', apiVersion: 'v1.4', rpmLimit: 40, dailyQuota: 800, isMultiSeller: false },
];

// 28 fictional reservation & experience-management sellers across 7 categories
export const DEMO_SELLERS: DemoSellerSeed[] = [
  { id: 'ds_01', externalSellerId: 'SLR-001', name: 'MetroWalks Paris', businessCategory: 'City Tours', region: 'FR', apiClientType: 'marketplace_aggregator', apiVersion: 'v2', dailyQuota: 600, monthlyQuota: 15000, telemetryAvailable: true, hasCredentials: true, integrationsCount: 3, consumerIds: ['dc_ota_euro', 'dc_direct_paris'], baseWeight: 1.4 },
  { id: 'ds_02', externalSellerId: 'SLR-002', name: 'Atrium Fine Arts Museum', businessCategory: 'Museum Experiences', region: 'FR', apiClientType: 'enterprise_erp', apiVersion: 'v2', dailyQuota: 700, monthlyQuota: 18000, telemetryAvailable: true, hasCredentials: true, integrationsCount: 2, consumerIds: ['dc_erp_museum', 'dc_ota_global'], baseWeight: 1.5 },
  { id: 'ds_03', externalSellerId: 'SLR-003', name: 'Nordic Fjord Cruises', businessCategory: 'Boat Tours', region: 'NO', apiClientType: 'marketplace_aggregator', apiVersion: 'v2', dailyQuota: 500, monthlyQuota: 12000, telemetryAvailable: true, hasCredentials: true, integrationsCount: 2, consumerIds: ['dc_ota_nordic', 'dc_webhook_relay'], baseWeight: 1.2 },
  { id: 'ds_04', externalSellerId: 'SLR-004', name: 'Riviera Boat Charters', businessCategory: 'Boat Tours', region: 'FR', apiClientType: 'direct_partner', apiVersion: 'v2', dailyQuota: 420, monthlyQuota: 10500, telemetryAvailable: true, hasCredentials: true, integrationsCount: 3, consumerIds: ['dc_pos_riviera', 'dc_ota_euro'], baseWeight: 1.3 },
  { id: 'ds_05', externalSellerId: 'SLR-005', name: 'Alpine Glacier Expeditions', businessCategory: 'Outdoor Adventures', region: 'CH', apiClientType: 'direct_partner', apiVersion: 'v2', dailyQuota: 450, monthlyQuota: 11000, telemetryAvailable: true, hasCredentials: true, integrationsCount: 2, consumerIds: ['dc_web_alpine', 'dc_ota_global'], baseWeight: 1.1 },
  { id: 'ds_06', externalSellerId: 'SLR-006', name: 'Catalonia Modernist Tours', businessCategory: 'Cultural Attractions', region: 'ES', apiClientType: 'direct_partner', apiVersion: 'v2', dailyQuota: 550, monthlyQuota: 14000, telemetryAvailable: true, hasCredentials: true, integrationsCount: 3, consumerIds: ['dc_direct_barca', 'dc_ota_euro'], baseWeight: 1.3 },
  { id: 'ds_07', externalSellerId: 'SLR-007', name: 'Thames Heritage Guides', businessCategory: 'Guided Experiences', region: 'UK', apiClientType: 'marketplace_aggregator', apiVersion: 'v2', dailyQuota: 480, monthlyQuota: 12000, telemetryAvailable: true, hasCredentials: true, integrationsCount: 2, consumerIds: ['dc_ota_global', 'dc_hotel_concierge'], baseWeight: 1.0 },
  { id: 'ds_08', externalSellerId: 'SLR-008', name: 'Solstice Concert Pavilion', businessCategory: 'Event Providers', region: 'DE', apiClientType: 'enterprise_erp', apiVersion: 'v2', dailyQuota: 650, monthlyQuota: 16000, telemetryAvailable: true, hasCredentials: true, integrationsCount: 2, consumerIds: ['dc_erp_museum', 'dc_webhook_relay'], baseWeight: 1.25 },
  { id: 'ds_09', externalSellerId: 'SLR-009', name: 'Venetian Lagoon Gondolas', businessCategory: 'Boat Tours', region: 'IT', apiClientType: 'marketplace_aggregator', apiVersion: 'v2', dailyQuota: 400, monthlyQuota: 10000, telemetryAvailable: true, hasCredentials: true, integrationsCount: 2, consumerIds: ['dc_ota_euro', 'dc_hotel_concierge'], baseWeight: 1.0 },
  { id: 'ds_10', externalSellerId: 'SLR-010', name: 'Copenhagen Harbor Kayaks', businessCategory: 'Outdoor Adventures', region: 'DK', apiClientType: 'marketplace_aggregator', apiVersion: 'v2', dailyQuota: 350, monthlyQuota: 8500, telemetryAvailable: true, hasCredentials: true, integrationsCount: 2, consumerIds: ['dc_ota_nordic'], baseWeight: 0.9 },
  { id: 'ds_11', externalSellerId: 'SLR-011', name: 'Roman Forum Lantern Walks', businessCategory: 'City Tours', region: 'IT', apiClientType: 'kiosk_terminal', apiVersion: 'v1.9', dailyQuota: 380, monthlyQuota: 9200, telemetryAvailable: true, hasCredentials: true, integrationsCount: 2, consumerIds: ['dc_kiosk_rome', 'dc_ota_global'], baseWeight: 0.95 },
  { id: 'ds_12', externalSellerId: 'SLR-012', name: 'Bavarian Castles Collective', businessCategory: 'Cultural Attractions', region: 'DE', apiClientType: 'analytics_connector', apiVersion: 'v1.8', dailyQuota: 500, monthlyQuota: 13000, telemetryAvailable: true, hasCredentials: true, integrationsCount: 2, consumerIds: ['dc_bi_exports', 'dc_ota_euro'], baseWeight: 1.05 },
  { id: 'ds_13', externalSellerId: 'SLR-013', name: 'Lisbon Sunset Catamarans', businessCategory: 'Boat Tours', region: 'PT', apiClientType: 'mobile_checkin', apiVersion: 'v2', dailyQuota: 320, monthlyQuota: 8000, telemetryAvailable: true, hasCredentials: true, integrationsCount: 2, consumerIds: ['dc_mobile_harbor', 'dc_ota_euro'], baseWeight: 0.85 },
  { id: 'ds_14', externalSellerId: 'SLR-014', name: 'Highland Summit Treks', businessCategory: 'Outdoor Adventures', region: 'UK', apiClientType: 'direct_partner', apiVersion: 'v2', dailyQuota: 300, monthlyQuota: 7500, telemetryAvailable: true, hasCredentials: true, integrationsCount: 1, consumerIds: ['dc_web_alpine'], baseWeight: 0.7 },
  { id: 'ds_15', externalSellerId: 'SLR-015', name: 'Vienna Symphony Salon', businessCategory: 'Event Providers', region: 'AT', apiClientType: 'enterprise_erp', apiVersion: 'v2', dailyQuota: 420, monthlyQuota: 10500, telemetryAvailable: true, hasCredentials: true, integrationsCount: 2, consumerIds: ['dc_erp_museum', 'dc_hotel_concierge'], baseWeight: 0.95 },
  { id: 'ds_16', externalSellerId: 'SLR-016', name: 'Amsterdam Canal Heritage', businessCategory: 'Boat Tours', region: 'NL', apiClientType: 'marketplace_aggregator', apiVersion: 'v2', dailyQuota: 520, monthlyQuota: 13000, telemetryAvailable: true, hasCredentials: true, integrationsCount: 3, consumerIds: ['dc_ota_euro', 'dc_ota_global'], baseWeight: 1.2 },
  { id: 'ds_17', externalSellerId: 'SLR-017', name: 'Loire Vineyard Cellars', businessCategory: 'Guided Experiences', region: 'FR', apiClientType: 'direct_partner', apiVersion: 'v2', dailyQuota: 300, monthlyQuota: 7200, telemetryAvailable: true, hasCredentials: true, integrationsCount: 1, consumerIds: ['dc_direct_paris'], baseWeight: 0.75 },
  { id: 'ds_18', externalSellerId: 'SLR-018', name: 'Prague Astronomical Observatory', businessCategory: 'Museum Experiences', region: 'CZ', apiClientType: 'marketplace_aggregator', apiVersion: 'v2', dailyQuota: 360, monthlyQuota: 9000, telemetryAvailable: true, hasCredentials: true, integrationsCount: 2, consumerIds: ['dc_ota_global'], baseWeight: 0.8 },
  { id: 'ds_19', externalSellerId: 'SLR-019', name: 'Dolomites Via Ferrata Club', businessCategory: 'Outdoor Adventures', region: 'IT', apiClientType: 'direct_partner', apiVersion: 'v2', dailyQuota: 280, monthlyQuota: 6800, telemetryAvailable: true, hasCredentials: true, integrationsCount: 1, consumerIds: ['dc_web_alpine'], baseWeight: 0.65 },
  { id: 'ds_20', externalSellerId: 'SLR-020', name: 'Brussels Art Nouveau Walks', businessCategory: 'City Tours', region: 'BE', apiClientType: 'marketplace_aggregator', apiVersion: 'v2', dailyQuota: 260, monthlyQuota: 6500, telemetryAvailable: true, hasCredentials: true, integrationsCount: 1, consumerIds: ['dc_ota_euro'], baseWeight: 0.6 },
  { id: 'ds_21', externalSellerId: 'SLR-021', name: 'Athens Acropolis Evening Guides', businessCategory: 'Guided Experiences', region: 'GR', apiClientType: 'marketplace_aggregator', apiVersion: 'v2', dailyQuota: 420, monthlyQuota: 10000, telemetryAvailable: true, hasCredentials: true, integrationsCount: 2, consumerIds: ['dc_ota_global', 'dc_hotel_concierge'], baseWeight: 1.0 },
  { id: 'ds_22', externalSellerId: 'SLR-022', name: 'Stockholm Archipelago Ferries', businessCategory: 'Boat Tours', region: 'SE', apiClientType: 'marketplace_aggregator', apiVersion: 'v2', dailyQuota: 380, monthlyQuota: 9500, telemetryAvailable: true, hasCredentials: true, integrationsCount: 2, consumerIds: ['dc_ota_nordic'], baseWeight: 0.85 },
  { id: 'ds_23', externalSellerId: 'SLR-023', name: 'Dublin Literary Pub Tours', businessCategory: 'City Tours', region: 'IE', apiClientType: 'direct_partner', apiVersion: 'v2', dailyQuota: 280, monthlyQuota: 7000, telemetryAvailable: true, hasCredentials: true, integrationsCount: 1, consumerIds: ['dc_hotel_concierge'], baseWeight: 0.55 },
  { id: 'ds_24', externalSellerId: 'SLR-024', name: 'Zurich Design Biennale', businessCategory: 'Event Providers', region: 'CH', apiClientType: 'legacy_client', apiVersion: 'v1.4', dailyQuota: 220, monthlyQuota: 5500, telemetryAvailable: true, hasCredentials: true, integrationsCount: 1, consumerIds: ['dc_legacy_v1'], baseWeight: 0.45 },
  // Explicit edge-case seller statuses (credentials_issued, inactive, unknown_activity, no_api_access, suspended)
  { id: 'ds_25', externalSellerId: 'SLR-025', name: 'Florence Artisan Workshops', businessCategory: 'Guided Experiences', region: 'IT', apiClientType: 'direct_partner', apiVersion: 'v2', dailyQuota: 300, monthlyQuota: 7500, telemetryAvailable: true, hasCredentials: true, integrationsCount: 1, consumerIds: ['dc_hotel_concierge'], baseWeight: 0 },
  { id: 'ds_26', externalSellerId: 'SLR-026', name: 'Reykjavik Geothermal Lagoon', businessCategory: 'Cultural Attractions', region: 'IS', apiClientType: 'marketplace_aggregator', apiVersion: 'v2', dailyQuota: 400, monthlyQuota: 10000, telemetryAvailable: false, hasCredentials: true, integrationsCount: 1, consumerIds: ['dc_ota_nordic'], baseWeight: 0 },
  { id: 'ds_27', externalSellerId: 'SLR-027', name: 'Bordeaux River Tasting Co.', businessCategory: 'Boat Tours', region: 'FR', apiClientType: 'none', apiVersion: '—', dailyQuota: 0, monthlyQuota: 0, baseStatus: 'no_api_access', telemetryAvailable: true, hasCredentials: false, integrationsCount: 0, consumerIds: [], baseWeight: 0 },
  { id: 'ds_28', externalSellerId: 'SLR-028', name: 'Marseille Night Expo Tickets', businessCategory: 'Event Providers', region: 'FR', apiClientType: 'legacy_client', apiVersion: 'v1.4', dailyQuota: 200, monthlyQuota: 5000, baseStatus: 'suspended', telemetryAvailable: true, hasCredentials: true, integrationsCount: 1, consumerIds: ['dc_legacy_v1'], baseWeight: 0 },
];

// Deterministic PRNG (Mulberry32) so charts and metrics are 100% consistent across renders
function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ENDPOINT_POOL: Array<{ method: string; path: string; category: string; avgMs: number; avgBytes: number; weight: number }> = [
  { method: 'GET', path: '/v2/sellers/:id/availability', category: 'availability', avgMs: 145, avgBytes: 11200, weight: 28 },
  { method: 'POST', path: '/v2/reservations', category: 'reservations', avgMs: 220, avgBytes: 4200, weight: 16 },
  { method: 'GET', path: '/v2/reservations/:id', category: 'reservations', avgMs: 110, avgBytes: 3800, weight: 11 },
  { method: 'GET', path: '/v2/products/:id/pricing', category: 'pricing', avgMs: 135, avgBytes: 5400, weight: 10 },
  { method: 'GET', path: '/v2/products', category: 'products', avgMs: 170, avgBytes: 16800, weight: 9 },
  { method: 'POST', path: '/v2/payments/authorize', category: 'payments', avgMs: 280, avgBytes: 2400, weight: 6 },
  { method: 'POST', path: '/v2/webhooks/dispatch', category: 'webhooks', avgMs: 195, avgBytes: 1900, weight: 6 },
  { method: 'POST', path: '/v2/oauth/token', category: 'authentication', avgMs: 90, avgBytes: 1100, weight: 4 },
  { method: 'GET', path: '/v2/customers/:id', category: 'customers', avgMs: 120, avgBytes: 2900, weight: 4 },
  { method: 'GET', path: '/v2/inventory/capacity', category: 'inventory', avgMs: 160, avgBytes: 6200, weight: 3 },
  { method: 'POST', path: '/v2/orders/checkout', category: 'orders', avgMs: 260, avgBytes: 3600, weight: 2 },
  { method: 'GET', path: '/v2/exports/catalog', category: 'data_export', avgMs: 420, avgBytes: 58000, weight: 1 },
];

export interface DemoAlertItem {
  id: string;
  ruleCode: string;
  sellerId: string | null;
  sellerName: string;
  apiConsumerId: string | null;
  consumerName: string;
  severity: 'informational' | 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'acknowledged' | 'investigating' | 'escalated' | 'resolved' | 'false_positive';
  assignee: string | null;
  titleEn: string;
  titleFr: string;
  summaryEn: string;
  summaryFr: string;
  detectionReasonEn: string;
  detectionReasonFr: string;
  explanationsEn: string[];
  explanationsFr: string[];
  recommendationsEn: string[];
  recommendationsFr: string[];
  evidence: Record<string, unknown>;
  createdAt: string;
}

export interface DemoNoteItem {
  id: string;
  entityType: 'alert' | 'seller';
  entityId: string;
  authorName: string;
  authorNameFr?: string;
  content: string;
  contentFr?: string;
  createdAt: string;
  updatedAt: string;
  isEdited: boolean;
}

export interface DemoPolicyItem {
  id: string;
  name: string;
  nameFr?: string;
  description: string;
  descriptionFr?: string;
  policyType: PolicySimulationInput['policyType'];
  limitValue: number;
  endpointPattern: string | null;
  targetSellerId: string | null;
  status: 'draft' | 'pending_approval' | 'active_local_evaluator';
  versionNumber: number;
  rollbackPlan: string;
  rollbackPlanFr?: string;
  updatedAt: string;
}

export interface DemoVisitorOverlay {
  scenario: DemoScenarioId;
  alertStatusOverrides: Record<string, DemoAlertItem['status']>;
  alertAssignees: Record<string, string | null>;
  notes: DemoNoteItem[];
  policies: DemoPolicyItem[];
  simulations: Array<{ id: string; createdAt: string; input: PolicySimulationInput; result: PolicySimulationResult }>;
}

const DEFAULT_DEMO_POLICIES: DemoPolicyItem[] = [
  {
    id: 'dpol_1',
    name: 'Availability Endpoint RPM Guard',
    nameFr: 'Protection débit — Endpoint Disponibilités',
    description: 'Protects shared availability caches during peak OTA channel syncs.',
    descriptionFr: 'Protège le cache partagé des disponibilités lors des pics de synchronisation OTA.',
    policyType: 'rpm',
    limitValue: 120,
    endpointPattern: '/availability',
    targetSellerId: null,
    status: 'active_local_evaluator',
    versionNumber: 2,
    rollbackPlan: 'Revert to v1 (180 RPM) if legitimate OTA partner sync exceeds 5% disruption.',
    rollbackPlanFr: 'Revenir à la v1 (180 RPM) si une synchronisation OTA légitime dépasse 5\u00A0% de perturbation.',
    updatedAt: '2026-11-18T10:00:00.000Z',
  },
  {
    id: 'dpol_2',
    name: 'Catalog Bulk Export Cap',
    nameFr: 'Plafond d’export massif du catalogue',
    description: 'Limits heavy catalog export pulls per hour to prevent downstream database contention.',
    descriptionFr: 'Limite les extractions volumineuses de catalogue par heure pour préserver les performances.',
    policyType: 'export_restriction',
    limitValue: 25,
    endpointPattern: '/exports',
    targetSellerId: null,
    status: 'draft',
    versionNumber: 1,
    rollbackPlan: 'Pause rule or issue partner-specific exception policy for approved nightly ETL.',
    rollbackPlanFr: 'Mettre en pause ou créer une exception dédiée pour les synchronisations nocturnes validées.',
    updatedAt: '2026-11-19T08:30:00.000Z',
  },
];

// Global ephemeral per-visitor demo overlay store (strictly isolated from PostgreSQL customer tenants)
declare global {
  var __aihDemoOverlays: Map<string, DemoVisitorOverlay> | undefined;
}

function getOverlayStore(): Map<string, DemoVisitorOverlay> {
  if (!globalThis.__aihDemoOverlays) {
    globalThis.__aihDemoOverlays = new Map();
  }
  return globalThis.__aihDemoOverlays;
}

export function getDemoOverlay(visitorId: string): DemoVisitorOverlay {
  const store = getOverlayStore();
  let overlay = store.get(visitorId);
  if (!overlay) {
    overlay = createCleanDemoOverlay();
    store.set(visitorId, overlay);
  }
  return overlay;
}

export function createCleanDemoOverlay(): DemoVisitorOverlay {
  return {
    scenario: 'seller_investigation',
    alertStatusOverrides: {},
    alertAssignees: {},
    notes: [
      {
        id: 'dnote_seed_1',
        entityType: 'seller',
        entityId: 'ds_04',
        authorName: 'Demo Analyst (Customer Success)',
        authorNameFr: 'Analyste Démo (Succès Client)',
        content:
          'Verified with Riviera Boat Charters onboarding contact: they recently connected a second OTA channel widget for summer previews.',
        contentFr:
          'Confirmé avec le contact onboarding de Riviera Boat Charters : un second widget OTA a été connecté récemment pour les prévisualisations d’été.',
        createdAt: '2026-11-19T09:15:00.000Z',
        updatedAt: '2026-11-19T09:15:00.000Z',
        isEdited: false,
      },
    ],
    policies: DEFAULT_DEMO_POLICIES.map((p) => ({ ...p })),
    simulations: [],
  };
}

export function resetDemoOverlay(visitorId: string): DemoVisitorOverlay {
  const fresh = createCleanDemoOverlay();
  getOverlayStore().set(visitorId, fresh);
  return fresh;
}

// Generate deterministic scenario events grounded in real timestamps
const scenarioEventCache = new Map<DemoScenarioId, EventMetricRow[]>();

export function getScenarioEvents(scenario: DemoScenarioId): EventMetricRow[] {
  const cached = scenarioEventCache.get(scenario);
  if (cached) return cached;

  const seedNum = DEMO_SCENARIOS.indexOf(scenario) * 7919 + 4201;
  const rng = createRng(seedNum);
  const nowMs = Date.UTC(2026, 10, 19, 20, 0, 0); // Stable anchor 2026-11-19T20:00Z
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const oneDayMs = 24 * 60 * 60 * 1000;

  const consumerById = new Map(DEMO_CONSUMERS.map((c) => [c.id, c]));
  const totalWeight = ENDPOINT_POOL.reduce((s, e) => s + e.weight, 0);

  function pickEndpoint() {
    let r = rng() * totalWeight;
    for (const ep of ENDPOINT_POOL) {
      r -= ep.weight;
      if (r <= 0) return ep;
    }
    return ENDPOINT_POOL[0];
  }

  const events: EventMetricRow[] = [];
  let seq = 1;

  // Baseline 7-day traffic across active sellers
  const baseCount = scenario === 'high_traffic' ? 1900 : 1250;
  const activeSellers = DEMO_SELLERS.filter((s) => s.baseWeight > 0);
  const sellerWeightTotal = activeSellers.reduce((s, x) => s + x.baseWeight, 0);

  function pickSeller() {
    let r = rng() * sellerWeightTotal;
    for (const s of activeSellers) {
      r -= s.baseWeight;
      if (r <= 0) return s;
    }
    return activeSellers[0];
  }

  for (let i = 0; i < baseCount; i++) {
    const seller = pickSeller();
    const consumerId = seller.consumerIds[Math.floor(rng() * seller.consumerIds.length)] || 'dc_ota_euro';
    const consumer = consumerById.get(consumerId)!;
    const ep = pickEndpoint();

    // Spread across 7 days, heavier in recent 24h for high_traffic
    const inLast24h = scenario === 'high_traffic' ? rng() < 0.42 : rng() < 0.22;
    const offsetMs = inLast24h
      ? Math.floor(rng() * oneDayMs)
      : oneDayMs + Math.floor(rng() * (sevenDaysMs - oneDayMs));
    const occurredAt = new Date(nowMs - offsetMs);

    let status = 200;
    const errRoll = rng();
    if (errRoll < 0.008) status = 500;
    else if (errRoll < 0.015) status = 401;
    else if (errRoll < 0.028) status = 400;
    else if (ep.method === 'POST') status = 201;

    const latency = Math.max(28, Math.round(ep.avgMs * (0.55 + rng() * 1.1)));
    const bytes = Math.max(420, Math.round(ep.avgBytes * (0.65 + rng() * 0.85)));

    events.push({
      id: `devt_${scenario.slice(0, 4)}_${seq++}`,
      occurredAt,
      httpMethod: ep.method,
      endpointTemplate: ep.path,
      operationCategory: ep.category,
      httpStatus: status,
      responseDurationMs: latency,
      responseSizeBytes: bytes,
      sellerId: seller.id,
      sellerName: seller.name,
      apiConsumerId: consumer.id,
      consumerName: consumer.name,
      environment: 'demo-sandbox',
    });
  }

  // Inject scenario-specific realistic anomalies so every scenario produces verifiable metrics & alerts
  if (scenario === 'seller_investigation' || scenario === 'high_traffic') {
    const riviera = DEMO_SELLERS.find((s) => s.id === 'ds_04')!;
    const count = scenario === 'seller_investigation' ? 240 : 190;
    for (let i = 0; i < count; i++) {
      const occurredAt = new Date(nowMs - Math.floor(rng() * 18 * 3600 * 1000));
      events.push({
        id: `devt_inv_${seq++}`,
        occurredAt,
        httpMethod: 'GET',
        endpointTemplate: '/v2/sellers/:id/availability',
        operationCategory: 'availability',
        httpStatus: rng() < 0.04 ? 429 : 200,
        responseDurationMs: Math.round(180 + rng() * 140),
        responseSizeBytes: Math.round(14500 + rng() * 6000),
        sellerId: riviera.id,
        sellerName: riviera.name,
        apiConsumerId: 'dc_ota_euro',
        consumerName: 'EuroPass OTA Aggregator',
        environment: 'demo-sandbox',
      });
    }
  }

  if (scenario === 'bulk_data_sync') {
    const bavarian = DEMO_SELLERS.find((s) => s.id === 'ds_12')!;
    for (let i = 0; i < 110; i++) {
      const occurredAt = new Date(nowMs - Math.floor(rng() * 6 * 3600 * 1000));
      events.push({
        id: `devt_bulk_${seq++}`,
        occurredAt,
        httpMethod: 'GET',
        endpointTemplate: '/v2/exports/catalog',
        operationCategory: 'data_export',
        httpStatus: 200,
        responseDurationMs: Math.round(520 + rng() * 440),
        responseSizeBytes: Math.round(62000 + rng() * 38000),
        sellerId: bavarian.id,
        sellerName: bavarian.name,
        apiConsumerId: 'dc_bi_exports',
        consumerName: 'Partner BI Data Sync',
        environment: 'demo-sandbox',
      });
    }
  }

  if (scenario === 'auth_problems') {
    const affectedIds = ['ds_03', 'ds_10', 'ds_22'];
    for (const sid of affectedIds) {
      const seller = DEMO_SELLERS.find((s) => s.id === sid)!;
      for (let i = 0; i < 42; i++) {
        const occurredAt = new Date(nowMs - Math.floor(rng() * 3 * 3600 * 1000));
        events.push({
          id: `devt_auth_${seq++}`,
          occurredAt,
          httpMethod: 'GET',
          endpointTemplate: '/v2/products/:id/pricing',
          operationCategory: 'pricing',
          httpStatus: i % 3 === 0 ? 403 : 401,
          responseDurationMs: Math.round(45 + rng() * 35),
          responseSizeBytes: 512,
          sellerId: seller.id,
          sellerName: seller.name,
          apiConsumerId: 'dc_ota_nordic',
          consumerName: 'Nordic Pass Aggregator',
          environment: 'demo-sandbox',
        });
      }
    }
  }

  if (scenario === 'rate_limit_simulation') {
    // High-density burst within narrow 1-minute windows for RPM simulator testing
    const metro = DEMO_SELLERS.find((s) => s.id === 'ds_01')!;
    const burstAnchor = nowMs - 2 * 3600 * 1000;
    for (let m = 0; m < 4; m++) {
      for (let k = 0; k < 155; k++) {
        events.push({
          id: `devt_rl_${seq++}`,
          occurredAt: new Date(burstAnchor + m * 60_000 + Math.floor(rng() * 55_000)),
          httpMethod: 'GET',
          endpointTemplate: '/v2/sellers/:id/availability',
          operationCategory: 'availability',
          httpStatus: k >= 120 ? 429 : 200,
          responseDurationMs: Math.round(130 + rng() * 190),
          responseSizeBytes: 9800,
          sellerId: metro.id,
          sellerName: metro.name,
          apiConsumerId: 'dc_ota_euro',
          consumerName: 'EuroPass OTA Aggregator',
          environment: 'demo-sandbox',
        });
      }
    }
  }

  if (scenario === 'integration_health_issue') {
    const solstice = DEMO_SELLERS.find((s) => s.id === 'ds_08')!;
    const atrium = DEMO_SELLERS.find((s) => s.id === 'ds_02')!;
    for (const seller of [solstice, atrium]) {
      for (let i = 0; i < 48; i++) {
        const occurredAt = new Date(nowMs - Math.floor(rng() * 8 * 3600 * 1000));
        events.push({
          id: `devt_hlth_${seq++}`,
          occurredAt,
          httpMethod: 'POST',
          endpointTemplate: '/v2/webhooks/dispatch',
          operationCategory: 'webhooks',
          httpStatus: i % 2 === 0 ? 502 : 503,
          responseDurationMs: Math.round(1150 + rng() * 900),
          responseSizeBytes: 1200,
          sellerId: seller.id,
          sellerName: seller.name,
          apiConsumerId: 'dc_webhook_relay',
          consumerName: 'Partner Webhook Relay',
          environment: 'demo-sandbox',
        });
      }
    }
  }

  events.sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());
  scenarioEventCache.set(scenario, events);
  return events;
}

export interface DemoSnapshot {
  scenario: DemoScenarioId;
  range: '24h' | '7d' | '30d' | '90d';
  analytics: DashboardAnalyticsPayload;
  sellers: Array<{
    id: string;
    externalSellerId: string;
    name: string;
    businessCategory: string;
    region: string;
    status: string;
    apiClientType: string;
    apiVersion: string;
    integrationsCount: number;
    requests: number;
    lastActivityAt: string | null;
    successRate: number;
    errorRate: number;
    quotaUsagePct: number;
    dailyQuota: number;
    openAlerts: number;
    health: HealthScoreResult;
    telemetryAvailable: boolean;
    consumerNames: string[];
  }>;
  alerts: DemoAlertItem[];
  notes: DemoNoteItem[];
  policies: DemoPolicyItem[];
  simulations: DemoVisitorOverlay['simulations'];
  eventsSample: EventMetricRow[];
}

export function buildDemoSnapshot(
  visitorId: string,
  range: '24h' | '7d' | '30d' | '90d' = '7d'
): DemoSnapshot {
  const overlay = getDemoOverlay(visitorId);
  const allEvents = getScenarioEvents(overlay.scenario);
  const rangeHours = range === '24h' ? 24 : range === '7d' ? 168 : range === '30d' ? 720 : 2160;
  const maxMs = allEvents[0]?.occurredAt.getTime() || Date.now();
  const cutoffMs = maxMs - rangeHours * 3600 * 1000;
  const events = allEvents.filter((e) => e.occurredAt.getTime() >= cutoffMs);

  const sellerQuotas = Object.fromEntries(DEMO_SELLERS.map((s) => [s.id, s.dailyQuota]));
  const consumerQuotas = Object.fromEntries(DEMO_CONSUMERS.map((c) => [c.id, c.dailyQuota]));

  // Detect real anomalies deterministically from scenario events
  const detected = detectAnomaliesFromEvents(allEvents, sellerQuotas);
  const alerts: DemoAlertItem[] = detected.map((cand, idx) => {
    const id = `dalt_${overlay.scenario}_${cand.ruleCode}_${cand.sellerId || idx}`;
    const status = overlay.alertStatusOverrides[id] || 'open';
    const assignee = overlay.alertAssignees[id] ?? null;
    return {
      id,
      ruleCode: cand.ruleCode,
      sellerId: cand.sellerId,
      sellerName: cand.sellerName,
      apiConsumerId: cand.apiConsumerId,
      consumerName: cand.consumerName,
      severity: cand.severity,
      status,
      assignee,
      titleEn: cand.titleEn,
      titleFr: cand.titleFr,
      summaryEn: cand.summaryEn,
      summaryFr: cand.summaryFr,
      detectionReasonEn: cand.detectionReasonEn,
      detectionReasonFr: cand.detectionReasonFr,
      explanationsEn: cand.explanationsEn,
      explanationsFr: cand.explanationsFr,
      recommendationsEn: cand.recommendationsEn,
      recommendationsFr: cand.recommendationsFr,
      evidence: {
        ...cand.evidenceSummary,
        sampleEventIds: cand.evidenceEventIds,
      },
      createdAt: new Date(maxMs - idx * 18 * 60_000).toISOString(),
    };
  });

  const openAlerts = alerts.filter((a) => a.status !== 'resolved' && a.status !== 'false_positive');
  const analytics = computeDashboardAnalytics({
    events,
    openAlertsCount: openAlerts.length,
    activeIntegrationsCount: DEMO_SELLERS.reduce((sum, s) => sum + s.integrationsCount, 0),
    consumerQuotas,
    rangeHours,
  });

  const consumerNameById = new Map(DEMO_CONSUMERS.map((c) => [c.id, c.name]));
  const eventsBySeller = new Map<string, EventMetricRow[]>();
  const last24hBySeller = new Map<string, number>();
  const cutoff24h = maxMs - 24 * 3600 * 1000;

  for (const ev of events) {
    if (!ev.sellerId) continue;
    const arr = eventsBySeller.get(ev.sellerId) || [];
    arr.push(ev);
    eventsBySeller.set(ev.sellerId, arr);
    if (ev.occurredAt.getTime() >= cutoff24h) {
      last24hBySeller.set(ev.sellerId, (last24hBySeller.get(ev.sellerId) || 0) + 1);
    }
  }

  const sellers = DEMO_SELLERS.map((s) => {
    const sEvents = eventsBySeller.get(s.id) || [];
    const health = computeHealthScore(sEvents);
    const sellerAlerts = openAlerts.filter((a) => a.sellerId === s.id);
    const highAlerts = sellerAlerts.filter((a) => a.severity === 'high' || a.severity === 'critical').length;
    const req24h = last24hBySeller.get(s.id) || 0;
    const quotaUsagePct = s.dailyQuota > 0 ? Math.min(180, Math.round((req24h / s.dailyQuota) * 100)) : 0;

    const status = deriveSellerStatus({
      baseStatus: s.baseStatus,
      telemetryAvailable: s.telemetryAvailable,
      requestCount: sEvents.length,
      quotaUsagePct,
      openHighAlerts: highAlerts,
      hasCredentials: s.hasCredentials,
    });

    return {
      id: s.id,
      externalSellerId: s.externalSellerId,
      name: s.name,
      businessCategory: s.businessCategory,
      region: s.region,
      status,
      apiClientType: s.apiClientType,
      apiVersion: s.apiVersion,
      integrationsCount: s.integrationsCount,
      requests: sEvents.length,
      lastActivityAt: sEvents[0]?.occurredAt.toISOString() ?? null,
      successRate: health.successRate,
      errorRate: health.errorRate,
      quotaUsagePct,
      dailyQuota: s.dailyQuota,
      openAlerts: sellerAlerts.length,
      health,
      telemetryAvailable: s.telemetryAvailable,
      consumerNames: s.consumerIds.map((cid) => consumerNameById.get(cid) || cid),
    };
  });

  return {
    scenario: overlay.scenario,
    range,
    analytics,
    sellers,
    alerts,
    notes: overlay.notes,
    policies: overlay.policies,
    simulations: overlay.simulations,
    eventsSample: events.slice(0, 250),
  };
}

export function runDemoSimulation(
  visitorId: string,
  input: PolicySimulationInput
): PolicySimulationResult {
  const overlay = getDemoOverlay(visitorId);
  const events = getScenarioEvents(overlay.scenario);
  const result = simulatePolicyOnEvents(events, input);
  overlay.simulations = [
    { id: `dsim_${Date.now()}`, createdAt: new Date().toISOString(), input, result },
    ...overlay.simulations.slice(0, 9),
  ];
  return result;
}
