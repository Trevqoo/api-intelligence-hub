import type { Pool } from 'pg';

export const SCHEMA_DDL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  email_verified_at TIMESTAMPTZ,
  preferred_locale TEXT NOT NULL DEFAULT 'en',
  preferred_theme TEXT NOT NULL DEFAULT 'system',
  timezone TEXT NOT NULL DEFAULT 'UTC',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users (email);

CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  industry TEXT NOT NULL DEFAULT 'saas',
  objective TEXT NOT NULL DEFAULT 'monitor_api_usage',
  timezone TEXT NOT NULL DEFAULT 'UTC',
  retention_days INTEGER NOT NULL DEFAULT 90,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS organizations_slug_idx ON organizations (slug);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  active_org_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
  ip_address TEXT,
  user_agent TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_hash_idx ON sessions (token_hash);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);

CREATE TABLE IF NOT EXISTS verification_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS verification_tokens_hash_idx ON verification_tokens (token_hash);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS password_reset_tokens_hash_idx ON password_reset_tokens (token_hash);

CREATE TABLE IF NOT EXISTS memberships (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'ORG_ADMIN',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS memberships_user_org_idx ON memberships (user_id, organization_id);
CREATE INDEX IF NOT EXISTS memberships_org_idx ON memberships (organization_id);

CREATE TABLE IF NOT EXISTS invitations (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'READ_ONLY_VIEWER',
  token_hash TEXT NOT NULL,
  invited_by_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending',
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS invitations_org_idx ON invitations (organization_id);
CREATE UNIQUE INDEX IF NOT EXISTS invitations_token_idx ON invitations (token_hash);

CREATE TABLE IF NOT EXISTS sellers (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  external_seller_id TEXT NOT NULL,
  name TEXT NOT NULL,
  business_category TEXT NOT NULL DEFAULT 'general',
  region TEXT NOT NULL DEFAULT 'EU',
  status TEXT NOT NULL DEFAULT 'unknown_activity',
  api_client_type TEXT NOT NULL DEFAULT 'direct_partner',
  api_version TEXT NOT NULL DEFAULT 'v2',
  daily_quota INTEGER NOT NULL DEFAULT 10000,
  monthly_quota INTEGER NOT NULL DEFAULT 250000,
  telemetry_available BOOLEAN NOT NULL DEFAULT TRUE,
  last_activity_at TIMESTAMPTZ,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS sellers_org_ext_idx ON sellers (organization_id, external_seller_id);
CREATE INDEX IF NOT EXISTS sellers_org_status_idx ON sellers (organization_id, status);

CREATE TABLE IF NOT EXISTS api_consumers (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  external_consumer_id TEXT NOT NULL,
  name TEXT NOT NULL,
  client_type TEXT NOT NULL DEFAULT 'direct_integration',
  status TEXT NOT NULL DEFAULT 'active',
  api_version TEXT NOT NULL DEFAULT 'v2',
  rpm_limit INTEGER NOT NULL DEFAULT 120,
  daily_quota INTEGER NOT NULL DEFAULT 50000,
  is_multi_seller BOOLEAN NOT NULL DEFAULT FALSE,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS api_consumers_org_ext_idx ON api_consumers (organization_id, external_consumer_id);

CREATE TABLE IF NOT EXISTS integrations (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  seller_id TEXT REFERENCES sellers(id) ON DELETE SET NULL,
  api_consumer_id TEXT NOT NULL REFERENCES api_consumers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  integration_type TEXT NOT NULL DEFAULT 'rest_api',
  status TEXT NOT NULL DEFAULT 'active',
  environment TEXT NOT NULL DEFAULT 'production',
  webhook_endpoint_label TEXT,
  webhook_failure_count INTEGER NOT NULL DEFAULT 0,
  last_seen_at TIMESTAMPTZ,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS integrations_org_idx ON integrations (organization_id);
CREATE INDEX IF NOT EXISTS integrations_seller_idx ON integrations (seller_id);

CREATE TABLE IF NOT EXISTS credential_metadata (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  api_consumer_id TEXT NOT NULL REFERENCES api_consumers(id) ON DELETE CASCADE,
  seller_id TEXT REFERENCES sellers(id) ON DELETE SET NULL,
  label TEXT NOT NULL,
  key_prefix TEXT NOT NULL,
  scopes_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'active',
  last_used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  rotated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS cred_meta_org_idx ON credential_metadata (organization_id);

CREATE TABLE IF NOT EXISTS data_sources (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  source_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'needs_configuration',
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  webhook_secret_hash TEXT,
  webhook_key_prefix TEXT,
  last_ingested_at TIMESTAMPTZ,
  last_error TEXT,
  total_events_ingested INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS data_sources_org_idx ON data_sources (organization_id);

CREATE TABLE IF NOT EXISTS ingestion_jobs (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  data_source_id TEXT REFERENCES data_sources(id) ON DELETE SET NULL,
  source_type TEXT NOT NULL,
  filename TEXT,
  status TEXT NOT NULL DEFAULT 'running',
  total_rows INTEGER NOT NULL DEFAULT 0,
  accepted_rows INTEGER NOT NULL DEFAULT 0,
  duplicate_rows INTEGER NOT NULL DEFAULT 0,
  rejected_rows INTEGER NOT NULL DEFAULT 0,
  error_sample_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ingestion_jobs_org_idx ON ingestion_jobs (organization_id, created_at);

CREATE TABLE IF NOT EXISTS endpoint_definitions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  http_method TEXT NOT NULL,
  endpoint_template TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'unknown',
  description TEXT,
  is_custom BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS endpoints_org_method_tpl_idx ON endpoint_definitions (organization_id, http_method, endpoint_template);

CREATE TABLE IF NOT EXISTS event_categories (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  label_en TEXT NOT NULL,
  label_fr TEXT NOT NULL,
  description_en TEXT,
  description_fr TEXT,
  is_system BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS event_categories_slug_idx ON event_categories (slug);

CREATE TABLE IF NOT EXISTS classification_rules (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 100,
  method_pattern TEXT NOT NULL DEFAULT '*',
  path_pattern TEXT NOT NULL,
  category TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS classification_rules_org_idx ON classification_rules (organization_id, priority);

CREATE TABLE IF NOT EXISTS api_events (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  event_hash TEXT NOT NULL,
  external_event_id TEXT,
  data_source_id TEXT REFERENCES data_sources(id) ON DELETE SET NULL,
  ingestion_job_id TEXT REFERENCES ingestion_jobs(id) ON DELETE SET NULL,
  api_consumer_id TEXT REFERENCES api_consumers(id) ON DELETE SET NULL,
  seller_id TEXT REFERENCES sellers(id) ON DELETE SET NULL,
  integration_id TEXT REFERENCES integrations(id) ON DELETE SET NULL,
  occurred_at TIMESTAMPTZ NOT NULL,
  http_method TEXT NOT NULL,
  endpoint_template TEXT NOT NULL,
  raw_path_redacted TEXT NOT NULL,
  operation_category TEXT NOT NULL DEFAULT 'unknown',
  classification_confidence TEXT NOT NULL DEFAULT 'deterministic',
  http_status INTEGER NOT NULL,
  response_duration_ms INTEGER NOT NULL DEFAULT 0,
  response_size_bytes INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'upload',
  environment TEXT NOT NULL DEFAULT 'production',
  correlation_id TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS api_events_org_hash_idx ON api_events (organization_id, event_hash);
CREATE INDEX IF NOT EXISTS api_events_org_time_idx ON api_events (organization_id, occurred_at);
CREATE INDEX IF NOT EXISTS api_events_org_seller_time_idx ON api_events (organization_id, seller_id, occurred_at);
CREATE INDEX IF NOT EXISTS api_events_org_cat_idx ON api_events (organization_id, operation_category);

CREATE TABLE IF NOT EXISTS usage_metrics (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  seller_id TEXT REFERENCES sellers(id) ON DELETE CASCADE,
  api_consumer_id TEXT REFERENCES api_consumers(id) ON DELETE CASCADE,
  bucket_start TIMESTAMPTZ NOT NULL,
  bucket_granularity TEXT NOT NULL DEFAULT 'hour',
  category TEXT NOT NULL DEFAULT 'all',
  total_requests INTEGER NOT NULL DEFAULT 0,
  success_count INTEGER NOT NULL DEFAULT 0,
  client_error_count INTEGER NOT NULL DEFAULT 0,
  server_error_count INTEGER NOT NULL DEFAULT 0,
  auth_error_count INTEGER NOT NULL DEFAULT 0,
  avg_duration_ms DOUBLE PRECISION NOT NULL DEFAULT 0,
  p95_duration_ms DOUBLE PRECISION NOT NULL DEFAULT 0,
  total_bytes INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS usage_metrics_org_bucket_idx ON usage_metrics (organization_id, bucket_start);

CREATE TABLE IF NOT EXISTS health_metrics (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  seller_id TEXT REFERENCES sellers(id) ON DELETE CASCADE,
  computed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  window_hours INTEGER NOT NULL DEFAULT 24,
  request_count INTEGER NOT NULL DEFAULT 0,
  success_rate DOUBLE PRECISION NOT NULL DEFAULT 0,
  error_rate DOUBLE PRECISION NOT NULL DEFAULT 0,
  auth_error_rate DOUBLE PRECISION NOT NULL DEFAULT 0,
  p50_latency_ms DOUBLE PRECISION NOT NULL DEFAULT 0,
  p95_latency_ms DOUBLE PRECISION NOT NULL DEFAULT 0,
  p99_latency_ms DOUBLE PRECISION NOT NULL DEFAULT 0,
  webhook_failure_rate DOUBLE PRECISION NOT NULL DEFAULT 0,
  health_score INTEGER,
  health_status TEXT NOT NULL DEFAULT 'insufficient_data',
  factor_breakdown_json JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS health_metrics_org_seller_idx ON health_metrics (organization_id, seller_id, computed_at);

CREATE TABLE IF NOT EXISTS anomalies (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  seller_id TEXT REFERENCES sellers(id) ON DELETE SET NULL,
  api_consumer_id TEXT REFERENCES api_consumers(id) ON DELETE SET NULL,
  rule_code TEXT NOT NULL,
  category TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'medium',
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  baseline_value DOUBLE PRECISION NOT NULL DEFAULT 0,
  observed_value DOUBLE PRECISION NOT NULL DEFAULT 0,
  relative_change_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
  threshold_value DOUBLE PRECISION NOT NULL DEFAULT 0,
  evidence_event_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS anomalies_org_time_idx ON anomalies (organization_id, detected_at);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  anomaly_id TEXT REFERENCES anomalies(id) ON DELETE SET NULL,
  seller_id TEXT REFERENCES sellers(id) ON DELETE SET NULL,
  api_consumer_id TEXT REFERENCES api_consumers(id) ON DELETE SET NULL,
  rule_code TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_fr TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'open',
  summary_en TEXT NOT NULL,
  summary_fr TEXT NOT NULL,
  detection_reason_en TEXT NOT NULL,
  detection_reason_fr TEXT NOT NULL,
  evidence_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  explanations_en_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  explanations_fr_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommendations_en_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommendations_fr_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  assigned_to_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  acknowledged_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS alerts_org_status_idx ON alerts (organization_id, status);
CREATE INDEX IF NOT EXISTS alerts_org_sev_idx ON alerts (organization_id, severity);

CREATE TABLE IF NOT EXISTS investigations (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  alert_id TEXT REFERENCES alerts(id) ON DELETE SET NULL,
  seller_id TEXT REFERENCES sellers(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'investigating',
  priority TEXT NOT NULL DEFAULT 'medium',
  assigned_to_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  decision_summary TEXT,
  evidence_refs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  created_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS investigations_org_idx ON investigations (organization_id, status);

CREATE TABLE IF NOT EXISTS internal_notes (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  seller_id TEXT REFERENCES sellers(id) ON DELETE CASCADE,
  alert_id TEXT REFERENCES alerts(id) ON DELETE CASCADE,
  investigation_id TEXT REFERENCES investigations(id) ON DELETE CASCADE,
  author_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  evidence_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_edited BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS internal_notes_org_entity_idx ON internal_notes (organization_id, entity_type, entity_id);

CREATE TABLE IF NOT EXISTS policies (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  policy_type TEXT NOT NULL,
  scope_type TEXT NOT NULL DEFAULT 'organization',
  target_seller_id TEXT REFERENCES sellers(id) ON DELETE SET NULL,
  target_consumer_id TEXT REFERENCES api_consumers(id) ON DELETE SET NULL,
  endpoint_pattern TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  active_version_number INTEGER NOT NULL DEFAULT 1,
  created_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS policies_org_idx ON policies (organization_id);

CREATE TABLE IF NOT EXISTS policy_versions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  policy_id TEXT NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  config_json JSONB NOT NULL,
  approval_status TEXT NOT NULL DEFAULT 'draft',
  approved_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  rollback_plan TEXT NOT NULL DEFAULT '',
  change_summary TEXT NOT NULL DEFAULT '',
  created_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS policy_versions_policy_idx ON policy_versions (policy_id, version_number);

CREATE TABLE IF NOT EXISTS policy_simulations (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  policy_id TEXT REFERENCES policies(id) ON DELETE SET NULL,
  policy_version_id TEXT REFERENCES policy_versions(id) ON DELETE SET NULL,
  window_start TIMESTAMPTZ NOT NULL,
  window_end TIMESTAMPTZ NOT NULL,
  config_snapshot_json JSONB NOT NULL,
  total_evaluated_requests INTEGER NOT NULL DEFAULT 0,
  exceeded_requests INTEGER NOT NULL DEFAULT 0,
  affected_consumers_count INTEGER NOT NULL DEFAULT 0,
  affected_sellers_count INTEGER NOT NULL DEFAULT 0,
  disruption_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
  results_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS policy_simulations_org_idx ON policy_simulations (organization_id, created_at);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  alert_id TEXT REFERENCES alerts(id) ON DELETE SET NULL,
  channel TEXT NOT NULL DEFAULT 'in_app',
  dedupe_key TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'medium',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  delivered_status TEXT NOT NULL DEFAULT 'delivered',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS notifications_org_idx ON notifications (organization_id, created_at);
CREATE INDEX IF NOT EXISTS notifications_dedupe_idx ON notifications (organization_id, dedupe_key);

CREATE TABLE IF NOT EXISTS notification_channels (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  channel_type TEXT NOT NULL,
  name TEXT NOT NULL,
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  throttle_minutes INTEGER NOT NULL DEFAULT 15,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS notif_channels_org_idx ON notification_channels (organization_id);

CREATE TABLE IF NOT EXISTS ai_insights (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  seller_id TEXT REFERENCES sellers(id) ON DELETE SET NULL,
  alert_id TEXT REFERENCES alerts(id) ON DELETE SET NULL,
  locale TEXT NOT NULL DEFAULT 'en',
  provider TEXT NOT NULL DEFAULT 'deterministic',
  model_name TEXT NOT NULL DEFAULT 'deterministic-evidence-v1',
  prompt_summary TEXT NOT NULL,
  response_json JSONB NOT NULL,
  evidence_refs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ai_insights_org_idx ON ai_insights (organization_id, created_at);

CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS audit_events_org_time_idx ON audit_events (organization_id, created_at);

CREATE TABLE IF NOT EXISTS subscription_metadata (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  plan_code TEXT NOT NULL DEFAULT 'workspace_evaluation',
  plan_name TEXT NOT NULL DEFAULT 'Workspace Evaluation',
  status TEXT NOT NULL DEFAULT 'active',
  billing_provider TEXT NOT NULL DEFAULT 'unconfigured',
  max_events_per_month INTEGER NOT NULL DEFAULT 500000,
  max_seats INTEGER NOT NULL DEFAULT 10,
  max_data_sources INTEGER NOT NULL DEFAULT 5,
  features_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  current_period_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  current_period_end TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS subscription_org_idx ON subscription_metadata (organization_id);

CREATE TABLE IF NOT EXISTS saved_filters (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  view_type TEXT NOT NULL,
  name TEXT NOT NULL,
  filter_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS saved_filters_org_user_idx ON saved_filters (organization_id, user_id, view_type);
`;

export async function applySchema(pool: Pool): Promise<void> {
  await pool.query(SCHEMA_DDL);
}
