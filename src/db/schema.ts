import {
  pgTable,
  text,
  integer,
  boolean,
  doublePrecision,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. Users
export const users = pgTable(
  'users',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    name: text('name').notNull(),
    emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
    preferredLocale: text('preferred_locale').notNull().default('en'),
    preferredTheme: text('preferred_theme').notNull().default('system'),
    timezone: text('timezone').notNull().default('UTC'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('users_email_idx').on(t.email)]
);

// 2. Organizations
export const organizations = pgTable(
  'organizations',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    industry: text('industry').notNull().default('saas'),
    objective: text('objective').notNull().default('monitor_api_usage'),
    timezone: text('timezone').notNull().default('UTC'),
    retentionDays: integer('retention_days').notNull().default(90),
    onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('organizations_slug_idx').on(t.slug)]
);

// 3. Sessions
export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    activeOrgId: text('active_org_id').references(() => organizations.id, { onDelete: 'set null' }),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('sessions_token_hash_idx').on(t.tokenHash),
    index('sessions_user_idx').on(t.userId),
  ]
);

// 4. Verification Tokens
export const verificationTokens = pgTable(
  'verification_tokens',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('verification_tokens_hash_idx').on(t.tokenHash)]
);

// 5. Password Reset Tokens
export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('password_reset_tokens_hash_idx').on(t.tokenHash)]
);

// 6. Memberships (RBAC)
export const memberships = pgTable(
  'memberships',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    role: text('role').notNull().default('ORG_ADMIN'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('memberships_user_org_idx').on(t.userId, t.organizationId),
    index('memberships_org_idx').on(t.organizationId),
  ]
);

// 7. Invitations
export const invitations = pgTable(
  'invitations',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    role: text('role').notNull().default('READ_ONLY_VIEWER'),
    tokenHash: text('token_hash').notNull(),
    invitedByUserId: text('invited_by_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: text('status').notNull().default('pending'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('invitations_org_idx').on(t.organizationId),
    uniqueIndex('invitations_token_idx').on(t.tokenHash),
  ]
);

// 8. Sellers
export const sellers = pgTable(
  'sellers',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    externalSellerId: text('external_seller_id').notNull(),
    name: text('name').notNull(),
    businessCategory: text('business_category').notNull().default('general'),
    region: text('region').notNull().default('EU'),
    status: text('status').notNull().default('unknown_activity'),
    apiClientType: text('api_client_type').notNull().default('direct_partner'),
    apiVersion: text('api_version').notNull().default('v2'),
    dailyQuota: integer('daily_quota').notNull().default(10000),
    monthlyQuota: integer('monthly_quota').notNull().default(250000),
    telemetryAvailable: boolean('telemetry_available').notNull().default(true),
    lastActivityAt: timestamp('last_activity_at', { withTimezone: true }),
    metadataJson: jsonb('metadata_json').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('sellers_org_ext_idx').on(t.organizationId, t.externalSellerId),
    index('sellers_org_status_idx').on(t.organizationId, t.status),
  ]
);

// 9. API Consumers
export const apiConsumers = pgTable(
  'api_consumers',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    externalConsumerId: text('external_consumer_id').notNull(),
    name: text('name').notNull(),
    clientType: text('client_type').notNull().default('direct_integration'),
    status: text('status').notNull().default('active'),
    apiVersion: text('api_version').notNull().default('v2'),
    rpmLimit: integer('rpm_limit').notNull().default(120),
    dailyQuota: integer('daily_quota').notNull().default(50000),
    isMultiSeller: boolean('is_multi_seller').notNull().default(false),
    metadataJson: jsonb('metadata_json').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('api_consumers_org_ext_idx').on(t.organizationId, t.externalConsumerId)]
);

// 10. Integrations
export const integrations = pgTable(
  'integrations',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    sellerId: text('seller_id').references(() => sellers.id, { onDelete: 'set null' }),
    apiConsumerId: text('api_consumer_id')
      .notNull()
      .references(() => apiConsumers.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    integrationType: text('integration_type').notNull().default('rest_api'),
    status: text('status').notNull().default('active'),
    environment: text('environment').notNull().default('production'),
    webhookEndpointLabel: text('webhook_endpoint_label'),
    webhookFailureCount: integer('webhook_failure_count').notNull().default(0),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
    metadataJson: jsonb('metadata_json').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('integrations_org_idx').on(t.organizationId),
    index('integrations_seller_idx').on(t.sellerId),
  ]
);

// 11. Credential Metadata (NO raw secrets stored)
export const credentialMetadata = pgTable(
  'credential_metadata',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    apiConsumerId: text('api_consumer_id')
      .notNull()
      .references(() => apiConsumers.id, { onDelete: 'cascade' }),
    sellerId: text('seller_id').references(() => sellers.id, { onDelete: 'set null' }),
    label: text('label').notNull(),
    keyPrefix: text('key_prefix').notNull(),
    scopesJson: jsonb('scopes_json').$type<string[]>().notNull().default([]),
    status: text('status').notNull().default('active'),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    rotatedAt: timestamp('rotated_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('cred_meta_org_idx').on(t.organizationId)]
);

// 12. Data Sources
export const dataSources = pgTable(
  'data_sources',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    sourceType: text('source_type').notNull(), // csv_upload | json_upload | jsonl_upload | webhook | synthetic_demo | cloudwatch | gcp_logging | datadog | loki | elastic | opentelemetry
    status: text('status').notNull().default('needs_configuration'), // connected | disconnected | needs_configuration | importing | error | unsupported
    configJson: jsonb('config_json').$type<Record<string, unknown>>().notNull().default({}),
    webhookSecretHash: text('webhook_secret_hash'),
    webhookKeyPrefix: text('webhook_key_prefix'),
    lastIngestedAt: timestamp('last_ingested_at', { withTimezone: true }),
    lastError: text('last_error'),
    totalEventsIngested: integer('total_events_ingested').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('data_sources_org_idx').on(t.organizationId)]
);

// 13. Ingestion Jobs
export const ingestionJobs = pgTable(
  'ingestion_jobs',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    dataSourceId: text('data_source_id').references(() => dataSources.id, { onDelete: 'set null' }),
    sourceType: text('source_type').notNull(),
    filename: text('filename'),
    status: text('status').notNull().default('running'), // running | completed | completed_with_errors | failed
    totalRows: integer('total_rows').notNull().default(0),
    acceptedRows: integer('accepted_rows').notNull().default(0),
    duplicateRows: integer('duplicate_rows').notNull().default(0),
    rejectedRows: integer('rejected_rows').notNull().default(0),
    errorSampleJson: jsonb('error_sample_json').$type<string[]>().notNull().default([]),
    createdByUserId: text('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('ingestion_jobs_org_idx').on(t.organizationId, t.createdAt)]
);

// 14. Endpoint Definitions
export const endpointDefinitions = pgTable(
  'endpoint_definitions',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    httpMethod: text('http_method').notNull(),
    endpointTemplate: text('endpoint_template').notNull(),
    category: text('category').notNull().default('unknown'),
    description: text('description'),
    isCustom: boolean('is_custom').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('endpoints_org_method_tpl_idx').on(t.organizationId, t.httpMethod, t.endpointTemplate)]
);

// 15. Event Categories
export const eventCategories = pgTable(
  'event_categories',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id').references(() => organizations.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    labelEn: text('label_en').notNull(),
    labelFr: text('label_fr').notNull(),
    descriptionEn: text('description_en'),
    descriptionFr: text('description_fr'),
    isSystem: boolean('is_system').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('event_categories_slug_idx').on(t.slug)]
);

// 16. Classification Rules
export const classificationRules = pgTable(
  'classification_rules',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    priority: integer('priority').notNull().default(100),
    methodPattern: text('method_pattern').notNull().default('*'),
    pathPattern: text('path_pattern').notNull(),
    category: text('category').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdByUserId: text('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('classification_rules_org_idx').on(t.organizationId, t.priority)]
);

// 17. API Events (Core Telemetry Table)
export const apiEvents = pgTable(
  'api_events',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    eventHash: text('event_hash').notNull(),
    externalEventId: text('external_event_id'),
    dataSourceId: text('data_source_id').references(() => dataSources.id, { onDelete: 'set null' }),
    ingestionJobId: text('ingestion_job_id').references(() => ingestionJobs.id, { onDelete: 'set null' }),
    apiConsumerId: text('api_consumer_id').references(() => apiConsumers.id, { onDelete: 'set null' }),
    sellerId: text('seller_id').references(() => sellers.id, { onDelete: 'set null' }),
    integrationId: text('integration_id').references(() => integrations.id, { onDelete: 'set null' }),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
    httpMethod: text('http_method').notNull(),
    endpointTemplate: text('endpoint_template').notNull(),
    rawPathRedacted: text('raw_path_redacted').notNull(),
    operationCategory: text('operation_category').notNull().default('unknown'),
    classificationConfidence: text('classification_confidence').notNull().default('deterministic'),
    httpStatus: integer('http_status').notNull(),
    responseDurationMs: integer('response_duration_ms').notNull().default(0),
    responseSizeBytes: integer('response_size_bytes').notNull().default(0),
    source: text('source').notNull().default('upload'),
    environment: text('environment').notNull().default('production'),
    correlationId: text('correlation_id'),
    metadataJson: jsonb('metadata_json').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('api_events_org_hash_idx').on(t.organizationId, t.eventHash),
    index('api_events_org_time_idx').on(t.organizationId, t.occurredAt),
    index('api_events_org_seller_time_idx').on(t.organizationId, t.sellerId, t.occurredAt),
    index('api_events_org_cat_idx').on(t.organizationId, t.operationCategory),
  ]
);

// 18. Usage Metrics (Derived Materialized Buckets)
export const usageMetrics = pgTable(
  'usage_metrics',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    sellerId: text('seller_id').references(() => sellers.id, { onDelete: 'cascade' }),
    apiConsumerId: text('api_consumer_id').references(() => apiConsumers.id, { onDelete: 'cascade' }),
    bucketStart: timestamp('bucket_start', { withTimezone: true }).notNull(),
    bucketGranularity: text('bucket_granularity').notNull().default('hour'),
    category: text('category').notNull().default('all'),
    totalRequests: integer('total_requests').notNull().default(0),
    successCount: integer('success_count').notNull().default(0),
    clientErrorCount: integer('client_error_count').notNull().default(0),
    serverErrorCount: integer('server_error_count').notNull().default(0),
    authErrorCount: integer('auth_error_count').notNull().default(0),
    avgDurationMs: doublePrecision('avg_duration_ms').notNull().default(0),
    p95DurationMs: doublePrecision('p95_duration_ms').notNull().default(0),
    totalBytes: integer('total_bytes').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('usage_metrics_org_bucket_idx').on(t.organizationId, t.bucketStart)]
);

// 19. Health Metrics (Derived Explainable Health Snapshots)
export const healthMetrics = pgTable(
  'health_metrics',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    sellerId: text('seller_id').references(() => sellers.id, { onDelete: 'cascade' }),
    computedAt: timestamp('computed_at', { withTimezone: true }).notNull().defaultNow(),
    windowHours: integer('window_hours').notNull().default(24),
    requestCount: integer('request_count').notNull().default(0),
    successRate: doublePrecision('success_rate').notNull().default(0),
    errorRate: doublePrecision('error_rate').notNull().default(0),
    authErrorRate: doublePrecision('auth_error_rate').notNull().default(0),
    p50LatencyMs: doublePrecision('p50_latency_ms').notNull().default(0),
    p95LatencyMs: doublePrecision('p95_latency_ms').notNull().default(0),
    p99LatencyMs: doublePrecision('p99_latency_ms').notNull().default(0),
    webhookFailureRate: doublePrecision('webhook_failure_rate').notNull().default(0),
    healthScore: integer('health_score'), // NULL when Insufficient Data
    healthStatus: text('health_status').notNull().default('insufficient_data'), // healthy | degraded | critical | insufficient_data
    factorBreakdownJson: jsonb('factor_breakdown_json').$type<Record<string, unknown>>().notNull().default({}),
  },
  (t) => [index('health_metrics_org_seller_idx').on(t.organizationId, t.sellerId, t.computedAt)]
);

// 20. Anomalies
export const anomalies = pgTable(
  'anomalies',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    sellerId: text('seller_id').references(() => sellers.id, { onDelete: 'set null' }),
    apiConsumerId: text('api_consumer_id').references(() => apiConsumers.id, { onDelete: 'set null' }),
    ruleCode: text('rule_code').notNull(),
    category: text('category').notNull(),
    severity: text('severity').notNull().default('medium'),
    detectedAt: timestamp('detected_at', { withTimezone: true }).notNull().defaultNow(),
    baselineValue: doublePrecision('baseline_value').notNull().default(0),
    observedValue: doublePrecision('observed_value').notNull().default(0),
    relativeChangePct: doublePrecision('relative_change_pct').notNull().default(0),
    thresholdValue: doublePrecision('threshold_value').notNull().default(0),
    evidenceEventIdsJson: jsonb('evidence_event_ids_json').$type<string[]>().notNull().default([]),
    detailsJson: jsonb('details_json').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('anomalies_org_time_idx').on(t.organizationId, t.detectedAt)]
);

// 21. Alerts
export const alerts = pgTable(
  'alerts',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    anomalyId: text('anomaly_id').references(() => anomalies.id, { onDelete: 'set null' }),
    sellerId: text('seller_id').references(() => sellers.id, { onDelete: 'set null' }),
    apiConsumerId: text('api_consumer_id').references(() => apiConsumers.id, { onDelete: 'set null' }),
    ruleCode: text('rule_code').notNull(),
    titleEn: text('title_en').notNull(),
    titleFr: text('title_fr').notNull(),
    severity: text('severity').notNull().default('medium'), // informational | low | medium | high | critical
    status: text('status').notNull().default('open'), // open | acknowledged | investigating | escalated | resolved | false_positive
    summaryEn: text('summary_en').notNull(),
    summaryFr: text('summary_fr').notNull(),
    detectionReasonEn: text('detection_reason_en').notNull(),
    detectionReasonFr: text('detection_reason_fr').notNull(),
    evidenceJson: jsonb('evidence_json').$type<Record<string, unknown>>().notNull().default({}),
    explanationsEnJson: jsonb('explanations_en_json').$type<string[]>().notNull().default([]),
    explanationsFrJson: jsonb('explanations_fr_json').$type<string[]>().notNull().default([]),
    recommendationsEnJson: jsonb('recommendations_en_json').$type<string[]>().notNull().default([]),
    recommendationsFrJson: jsonb('recommendations_fr_json').$type<string[]>().notNull().default([]),
    assignedToUserId: text('assigned_to_user_id').references(() => users.id, { onDelete: 'set null' }),
    acknowledgedAt: timestamp('acknowledged_at', { withTimezone: true }),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('alerts_org_status_idx').on(t.organizationId, t.status),
    index('alerts_org_sev_idx').on(t.organizationId, t.severity),
  ]
);

// 22. Investigations
export const investigations = pgTable(
  'investigations',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    alertId: text('alert_id').references(() => alerts.id, { onDelete: 'set null' }),
    sellerId: text('seller_id').references(() => sellers.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    status: text('status').notNull().default('investigating'),
    priority: text('priority').notNull().default('medium'),
    assignedToUserId: text('assigned_to_user_id').references(() => users.id, { onDelete: 'set null' }),
    decisionSummary: text('decision_summary'),
    evidenceRefsJson: jsonb('evidence_refs_json').$type<Record<string, unknown>[]>().notNull().default([]),
    openedAt: timestamp('opened_at', { withTimezone: true }).notNull().defaultNow(),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    createdByUserId: text('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('investigations_org_idx').on(t.organizationId, t.status)]
);

// 23. Internal Notes
export const internalNotes = pgTable(
  'internal_notes',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    entityType: text('entity_type').notNull(), // alert | seller | investigation
    entityId: text('entity_id').notNull(),
    sellerId: text('seller_id').references(() => sellers.id, { onDelete: 'cascade' }),
    alertId: text('alert_id').references(() => alerts.id, { onDelete: 'cascade' }),
    investigationId: text('investigation_id').references(() => investigations.id, { onDelete: 'cascade' }),
    authorUserId: text('author_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    content: text('content').notNull(),
    evidenceJson: jsonb('evidence_json').$type<Record<string, unknown>[]>().notNull().default([]),
    isEdited: boolean('is_edited').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('internal_notes_org_entity_idx').on(t.organizationId, t.entityType, t.entityId)]
);

// 24. Policies
export const policies = pgTable(
  'policies',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    policyType: text('policy_type').notNull(), // rpm | rph | daily_quota | monthly_quota | endpoint_limit | burst_protection | concurrency | credential_permission | export_restriction | access_scope | exception
    scopeType: text('scope_type').notNull().default('organization'), // organization | seller | api_consumer | endpoint
    targetSellerId: text('target_seller_id').references(() => sellers.id, { onDelete: 'set null' }),
    targetConsumerId: text('target_consumer_id').references(() => apiConsumers.id, { onDelete: 'set null' }),
    endpointPattern: text('endpoint_pattern'),
    status: text('status').notNull().default('draft'), // draft | pending_approval | active_local_evaluator | paused | archived
    activeVersionNumber: integer('active_version_number').notNull().default(1),
    createdByUserId: text('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('policies_org_idx').on(t.organizationId)]
);

// 25. Policy Versions
export const policyVersions = pgTable(
  'policy_versions',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    policyId: text('policy_id')
      .notNull()
      .references(() => policies.id, { onDelete: 'cascade' }),
    versionNumber: integer('version_number').notNull(),
    configJson: jsonb('config_json').$type<Record<string, unknown>>().notNull(),
    approvalStatus: text('approval_status').notNull().default('draft'), // draft | pending_approval | approved | rejected | rolled_back
    approvedByUserId: text('approved_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    rollbackPlan: text('rollback_plan').notNull().default(''),
    changeSummary: text('change_summary').notNull().default(''),
    createdByUserId: text('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('policy_versions_policy_idx').on(t.policyId, t.versionNumber)]
);

// 26. Policy Simulations
export const policySimulations = pgTable(
  'policy_simulations',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    policyId: text('policy_id').references(() => policies.id, { onDelete: 'set null' }),
    policyVersionId: text('policy_version_id').references(() => policyVersions.id, { onDelete: 'set null' }),
    windowStart: timestamp('window_start', { withTimezone: true }).notNull(),
    windowEnd: timestamp('window_end', { withTimezone: true }).notNull(),
    configSnapshotJson: jsonb('config_snapshot_json').$type<Record<string, unknown>>().notNull(),
    totalEvaluatedRequests: integer('total_evaluated_requests').notNull().default(0),
    exceededRequests: integer('exceeded_requests').notNull().default(0),
    affectedConsumersCount: integer('affected_consumers_count').notNull().default(0),
    affectedSellersCount: integer('affected_sellers_count').notNull().default(0),
    disruptionPct: doublePrecision('disruption_pct').notNull().default(0),
    resultsJson: jsonb('results_json').$type<Record<string, unknown>>().notNull().default({}),
    createdByUserId: text('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('policy_simulations_org_idx').on(t.organizationId, t.createdAt)]
);

// 27. Notifications
export const notifications = pgTable(
  'notifications',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
    alertId: text('alert_id').references(() => alerts.id, { onDelete: 'set null' }),
    channel: text('channel').notNull().default('in_app'),
    dedupeKey: text('dedupe_key').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    severity: text('severity').notNull().default('medium'),
    isRead: boolean('is_read').notNull().default(false),
    deliveredStatus: text('delivered_status').notNull().default('delivered'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('notifications_org_idx').on(t.organizationId, t.createdAt),
    index('notifications_dedupe_idx').on(t.organizationId, t.dedupeKey),
  ]
);

// 28. Notification Channels
export const notificationChannels = pgTable(
  'notification_channels',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    channelType: text('channel_type').notNull(), // in_app | email | slack | webhook
    name: text('name').notNull(),
    configJson: jsonb('config_json').$type<Record<string, unknown>>().notNull().default({}),
    isEnabled: boolean('is_enabled').notNull().default(true),
    throttleMinutes: integer('throttle_minutes').notNull().default(15),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('notif_channels_org_idx').on(t.organizationId)]
);

// 29. AI Insights
export const aiInsights = pgTable(
  'ai_insights',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    sellerId: text('seller_id').references(() => sellers.id, { onDelete: 'set null' }),
    alertId: text('alert_id').references(() => alerts.id, { onDelete: 'set null' }),
    locale: text('locale').notNull().default('en'),
    provider: text('provider').notNull().default('deterministic'),
    modelName: text('model_name').notNull().default('deterministic-evidence-v1'),
    promptSummary: text('prompt_summary').notNull(),
    responseJson: jsonb('response_json').$type<Record<string, unknown>>().notNull(),
    evidenceRefsJson: jsonb('evidence_refs_json').$type<Record<string, unknown>[]>().notNull().default([]),
    createdByUserId: text('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('ai_insights_org_idx').on(t.organizationId, t.createdAt)]
);

// 30. Audit Events
export const auditEvents = pgTable(
  'audit_events',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id').references(() => organizations.id, { onDelete: 'cascade' }),
    actorUserId: text('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    targetType: text('target_type').notNull(),
    targetId: text('target_id'),
    metadataJson: jsonb('metadata_json').$type<Record<string, unknown>>().notNull().default({}),
    ipAddress: text('ip_address'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('audit_events_org_time_idx').on(t.organizationId, t.createdAt)]
);

// 31. Subscription Metadata (Commercialization foundation — no invented prices)
export const subscriptionMetadata = pgTable(
  'subscription_metadata',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    planCode: text('plan_code').notNull().default('workspace_evaluation'),
    planName: text('plan_name').notNull().default('Workspace Evaluation'),
    status: text('status').notNull().default('active'),
    billingProvider: text('billing_provider').notNull().default('unconfigured'),
    maxEventsPerMonth: integer('max_events_per_month').notNull().default(500000),
    maxSeats: integer('max_seats').notNull().default(10),
    maxDataSources: integer('max_data_sources').notNull().default(5),
    featuresJson: jsonb('features_json').$type<Record<string, boolean>>().notNull().default({}),
    currentPeriodStart: timestamp('current_period_start', { withTimezone: true }).notNull().defaultNow(),
    currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('subscription_org_idx').on(t.organizationId)]
);

// 32. Saved Filters
export const savedFilters = pgTable(
  'saved_filters',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    viewType: text('view_type').notNull(), // sellers | events | alerts | dashboard
    name: text('name').notNull(),
    filterJson: jsonb('filter_json').$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('saved_filters_org_user_idx').on(t.organizationId, t.userId, t.viewType)]
);
