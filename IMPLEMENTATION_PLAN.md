# API Intelligence Hub — Implementation Plan

## Objective
Build **API Intelligence Hub**, a bilingual (English default, French secondary), multi-tenant, enterprise-grade SaaS platform for API observability, seller intelligence, operational health, anomaly detection, investigations, policy simulation, and AI-assisted analysis.

## Workspace Boundary
All application files live inside `api-intelligence-hub/` so that existing projects in the parent playground directory remain untouched.

## Milestones & Completion Gates

### Milestone 1 — Architecture and Branding
- Project scaffolding (Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS v4, Drizzle ORM + PostgreSQL, next-intl, Vitest, Playwright)
- Local persistent PostgreSQL server via `@electric-sql/pglite` + `@electric-sql/pglite-socket`, plus production `docker-compose.yml` + `Dockerfile`
- Original SVG + PNG Brand Identity (rounded hexagonal ribbon emblem with 3 ascending bars, flowing connection curve, 3 circular nodes) across all 9 required asset formats
- Reusable design system tokens (light/dark mode, reduced motion, accessible focus states) and core UI primitives
- Bilingual i18n architecture (`en` default, `fr` secondary) with namespaced translations and instant switching
- **Gate:** Typecheck, lint, unit tests, SVG/PNG brand assets verified, app boots and renders brand showcase in browser.

### Milestone 2 — Public Marketing Website
- Responsive bilingual navigation, language switcher, theme switcher
- Pages: `/`, `/product`, `/features`, `/solutions`, `/how-it-works`, `/security`, `/docs`, `/contact`, `/privacy`, `/legal`
- Interactive animated Hero visualization (`API Consumers → API Events → Intelligence Engine → Insights & Actions`)
- Feature showcases, Seller Intelligence preview, Intelligent Alert explainer, API Health preview, Policy Management preview, Interactive Demo entry, Security & Privacy accuracy, FAQ, Footer
- **Gate:** All public routes respond 200, bilingual EN/FR verified, desktop/tablet/mobile & light/dark visual check in browser, zero dead links, zero console errors.

### Milestone 3 — Authentication, Organizations, RBAC & Onboarding
- Full PostgreSQL Drizzle schema (28 entities covering auth, multi-tenancy, sellers, consumers, integrations, ingestion, events, classification, metrics, anomalies, alerts, investigations, notes, policies, simulations, notifications, AI insights, audits, subscriptions)
- Real scrypt password auth, hashed opaque HttpOnly sessions, email verification flow, forgot/reset password flow, profile & security settings
- Multi-tenancy with strict server-side `requireOrgAccess()` tenant isolation & 5 RBAC roles (`ORG_ADMIN`, `SECURITY_ANALYST`, `TECHNICAL_ANALYST`, `CUSTOMER_SUCCESS`, `READ_ONLY_VIEWER`)
- Team invitation workflow
- 6-step Onboarding Wizard (`/onboarding`)
- **Gate:** Auth, session, RBAC, and cross-organization isolation integration & browser tests pass.

### Milestone 4 — Public Interactive Demo & Main Dashboard
- Isolated Demo Sandbox (`/demo`) requiring zero account/credentials, completely segregated from production organization data
- Fictional reservation & experience-management dataset with 28 sellers across City Tours, Museum Experiences, Boat Tours, Outdoor Adventures, Cultural Attractions, Guided Experiences, Event Providers
- 7 switchable Demo Scenarios (Normal Operations, High Traffic, Bulk Data Sync, Auth Problems, Rate Limit Simulation, Seller Investigation, Integration Health Issue)
- Persistent per-visitor demo state with Reset Demo control
- Main Dashboard KPI cards, interactive Recharts visualizations, date/comparison filters, CSV/JSON exports, evidence-backed Executive Summary
- **Gate:** Demo works end-to-end without auth, all 7 scenarios update metrics & charts mathematically, Reset Demo restores clean state, zero impact on real orgs.

### Milestone 5 — API Data Engine
- Working CSV, JSON, JSONL upload ingestion + Authenticated Webhook endpoint (`/api/ingest/webhook`) + Synthetic event generator
- Pipeline: `Collect → Validate → Normalize → Associate → Categorize → Aggregate → Analyze → Store → Display`
- Deduplication, credential redaction, ingestion job status tracking, error reporting
- API Consumer vs. Seller separation (supporting multi-seller marketplace integrations)
- Automatic 14-category classification engine with editable admin rules + `Unknown`/`Unclassified` fallback
- Universal API Connector Wizard + Event Explorer + BI Analytics
- **Gate:** Real uploaded files and webhook events normalize, classify, aggregate accurately, and match stored event counts.

### Milestone 6 — Seller API Intelligence Center & API Health Center
- Seller Directory with search, sort, filters, saved filters, pagination, CSV export, all 8 distinct statuses (never guessing inactive when telemetry is absent)
- 10-tab Seller Profile (Overview with business interpretation, API Activity, Feature Usage, API Connections, Health Analytics, Alerts, Investigations, Internal Notes, Policies & Quotas, Reports)
- Platform Health Center + Per-Seller Health Analytics + Explainable 0–100 Health Score with factor breakdown & `"Insufficient Data"` guard
- **Gate:** Seller profiles and health scores strictly reflect underlying database records.

### Milestone 7 — Intelligent Anomaly Detection, Alerts & Investigations
- Hybrid rule-based + statistical baseline (rolling mean, percentile, relative change, batch-sync awareness) detection engine
- Plain-language bilingual 5-part Alert explanations (What happened, Why detected, Supporting evidence, Possible explanations, Recommended actions)
- 5 severities, 6 investigation statuses, internal notes (create/edit/assign/decisions/evidence), audit history
- In-app Notification Center + webhook/Slack/email channel configuration with deduplication & storm throttling
- **Gate:** Full anomaly detection → alert → note → status change → persistence & permission verification.

### Milestone 8 — API Policy & Quota Management + Simulator
- All 11 policy types, policy versioning, draft/approval/rollback workflow
- Real historical policy simulation engine computed over stored event timestamps & windows (RPM, RPH, daily, monthly, endpoint-specific)
- Clear local evaluator enforcement safety boundary (no fake remote gateway blocking, no automated AI suspension)
- **Gate:** Policy simulations produce exact verifiable counts against stored events.

### Milestone 9 — AI Intelligence Assistant
- Provider-agnostic AI engine (Gemini, OpenAI-compatible, plus deterministic evidence-backed fallback requiring no API key)
- Tenant-scoped, RBAC-checked deterministic tool queries, prompt-injection sanitization, bilingual EN/FR structured responses with evidence references
- **Gate:** Assistant answers all key questions accurately in EN and FR, never invents stats, respects tenant boundaries.

### Milestone 10 — Integrations, SaaS Settings, Reports & Help Center
- Organization settings, team management, retention & GDPR export/deletion workflows, subscription metadata abstraction (without invented prices), audit logs
- Downloadable reports (Executive, Seller Health, Security, Quota)
- Bilingual Help Center (10 non-technical guides + separate Technical Reference)
- **Gate:** Settings, reports, docs, and honest connector status badges verified.

### Milestone 11 — Final Quality Review
- Full `tsc --noEmit`, ESLint, Vitest unit & integration suites, Playwright E2E Journeys A–I
- Live browser visual verification across Desktop/Tablet/Mobile, Light/Dark, EN/FR with screenshots
- Security, accessibility, localization, data integrity, and responsive audits.
