import type { DashboardAnalyticsPayload, EventMetricRow, HealthScoreResult } from '@/lib/analytics/engine';
import type { DemoScenarioId } from '@/lib/demo/engine';
import type { PolicySimulationResult } from '@/lib/policies/simulator';

export interface WorkspaceSeller {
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
}

export interface WorkspaceAlert {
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

export interface WorkspaceNote {
  id: string;
  entityType: 'alert' | 'seller' | 'investigation';
  entityId: string;
  authorUserId?: string;
  authorName: string;
  authorNameFr?: string;
  content: string;
  contentFr?: string;
  isEdited: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspacePolicy {
  id: string;
  name: string;
  nameFr?: string;
  description: string;
  descriptionFr?: string;
  policyType: string;
  limitValue: number;
  endpointPattern: string | null;
  targetSellerId: string | null;
  status: string;
  versionNumber: number;
  approvalStatus?: string;
  rollbackPlan: string;
  rollbackPlanFr?: string;
  updatedAt: string;
}

export interface WorkspaceSimulationRecord {
  id: string;
  createdAt: string;
  input: Record<string, unknown>;
  result: Partial<PolicySimulationResult> & {
    totalEvaluatedRequests: number;
    exceededRequests: number;
    affectedConsumersCount: number;
    affectedSellersCount: number;
    disruptionPct: number;
  };
}

export interface WorkspaceData {
  mode: 'demo' | 'authenticated';
  scenario?: DemoScenarioId;
  range: '24h' | '7d' | '30d' | '90d';
  organization?: {
    id: string;
    name: string;
    slug: string;
    industry: string;
    timezone: string;
    retentionDays: number;
  } | null;
  currentUser?: {
    id: string;
    name: string;
    email: string;
    emailVerifiedAt: string | null;
    preferredLocale: string;
    preferredTheme: string;
    timezone: string;
  };
  currentRole?: string;
  memberships?: Array<{
    membershipId: string;
    organizationId: string;
    organizationName: string;
    role: string;
  }>;
  analytics: DashboardAnalyticsPayload;
  sellers: WorkspaceSeller[];
  alerts: WorkspaceAlert[];
  notes: WorkspaceNote[];
  policies: WorkspacePolicy[];
  simulations: WorkspaceSimulationRecord[];
  eventsSample: Array<Omit<EventMetricRow, 'occurredAt'> & { occurredAt: string | Date }>;
  dataSources?: Array<{
    id: string;
    name: string;
    sourceType: string;
    status: string;
    webhookKeyPrefix: string | null;
    lastIngestedAt: string | null;
    lastError: string | null;
    totalEventsIngested: number;
  }>;
  ingestionJobs?: Array<{
    id: string;
    sourceType: string;
    filename: string | null;
    status: string;
    totalRows: number;
    acceptedRows: number;
    duplicateRows: number;
    rejectedRows: number;
    errorSamples: string[];
    createdAt: string;
  }>;
  classificationRules?: Array<{
    id: string;
    name: string;
    priority: number;
    methodPattern: string;
    pathPattern: string;
    category: string;
    isActive: boolean;
  }>;
  notifications?: Array<{
    id: string;
    title: string;
    body: string;
    severity: string;
    isRead: boolean;
    createdAt: string;
  }>;
  notificationChannels?: Array<{
    id: string;
    channelType: string;
    name: string;
    isEnabled: boolean;
    throttleMinutes: number;
  }>;
  subscription?: {
    planCode: string;
    planName: string;
    status: string;
    billingProvider: string;
    maxEventsPerMonth: number;
    maxSeats: number;
    maxDataSources: number;
  } | null;
  auditEvents?: Array<{
    id: string;
    action: string;
    targetType: string;
    targetId: string | null;
    actorName: string | null;
    createdAt: string;
  }>;
}
