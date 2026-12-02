# API Intelligence Hub — System Architecture

## Architectural Style
Modular monolith built with Next.js 16 (App Router) and TypeScript in strict mode. Business logic is isolated in pure, testable domain modules under `src/lib/`, separate from HTTP transport (`src/app/api/`) and React UI (`src/components/`, `src/app/`).

## Technology Stack
- **Frontend:** Next.js 16, React 19, TypeScript 5.9, Tailwind CSS v4, Lucide React, Recharts
- **Internationalization:** `next-intl` v4 with namespaced English (`en`, default) and French (`fr`) dictionaries stored in `messages/en/` and `messages/fr/`. Cookie-backed (`api_hub_locale`) + authenticated user DB preference for instant state-preserving switching.
- **Database:** PostgreSQL schema authored with Drizzle ORM (`drizzle-orm/pg-core`).
  - **Local development (no Docker required):** Embedded PostgreSQL via `@electric-sql/pglite` served over standard PostgreSQL wire protocol via `@electric-sql/pglite-socket` (`127.0.0.1:5433`), persisted on disk in `data/pgdata/`.
  - **Production / Docker:** Standard PostgreSQL 16 via `docker-compose.yml` and `pg` (`node-postgres`). Both modes use identical PostgreSQL SQL, schema, and connection code.
- **Authentication & Sessions:** Password hashing with Node `crypto.scryptSync` + 16-byte random salt + `crypto.timingSafeEqual`. Opaque 32-byte random session tokens stored as SHA-256 hashes in PostgreSQL `sessions` table; transmitted in `HttpOnly`, `SameSite=Lax`, `Path=/` cookies.
- **Validation:** Zod v4 schemas on all API routes and ingestion payloads.
- **Testing:** Vitest (unit + database/API integration) and Playwright (end-to-end browser verification).

## Security & Tenant Isolation Boundaries
1. **Multi-Tenancy:** Every tenant-owned table includes `organization_id` with foreign keys and composite indexes `(organization_id, ...)`. Every API route resolves the authenticated session, verifies membership via `requireOrgAccess(orgId, permission)`, and scopes all SQL `WHERE` clauses strictly to `organization_id`.
2. **RBAC:** Five explicit roles (`ORG_ADMIN`, `SECURITY_ANALYST`, `TECHNICAL_ANALYST`, `CUSTOMER_SUCCESS`, `READ_ONLY_VIEWER`) checked server-side on every read/write/admin operation.
3. **Demo Isolation:** The public interactive demo operates in a dedicated sandbox layer (`demo-sandbox`) backed by isolated fictional booking/experience datasets and ephemeral per-visitor state (`demo_sessions`). Demo endpoints never query, mutate, or expose real customer organization rows.
4. **Ingestion Security:** File uploads enforce size/type limits, sanitize fields, redact credential headers/tokens (`Authorization`, `x-api-key`, `password`, `token`, `secret`), deduplicate events via deterministic hash, and protect webhook ingestion with secret verification + timestamp replay window + in-memory rate limiting.
5. **AI Safety:** The AI layer never generates SQL or executes arbitrary queries. It invokes strictly typed, tenant-scoped deterministic query functions, strips prompt-injection control sequences from untrusted log strings, and returns evidence-backed responses (with full deterministic fallback when no external AI key is configured).

## Directory Structure
```text
api-intelligence-hub/
├── public/brand/            # Canonical SVG + exported PNG brand assets
├── messages/
│   ├── en/                  # Namespaced English translations
│   └── fr/                  # Namespaced French translations
├── scripts/                 # Local PGlite Postgres server, migrations, seed, brand PNG export
├── src/
│   ├── app/                 # Next.js App Router pages & REST API route handlers
│   ├── components/
│   │   ├── brand/           # BrandLogo & brand showcase components
│   │   ├── ui/              # Reusable design system primitives
│   │   ├── marketing/       # Public website components & interactive visualizations
│   │   └── dashboard/       # Authenticated & demo workspace views
│   ├── db/                  # Drizzle PostgreSQL schema, client, migration DDL
│   ├── i18n/                # next-intl request config & locale utilities
│   └── lib/
│       ├── auth/            # Password hashing, session management, RBAC permissions
│       ├── ingestion/       # Normalization, redaction, CSV/JSON/JSONL parser, pipeline
│       ├── classification/  # 14-category deterministic endpoint classifier
│       ├── analytics/       # Aggregations, health score, seller intelligence
│       ├── anomaly/         # Rule-based + statistical baseline anomaly detector
│       ├── policies/        # Policy versioning & historical simulation engine
│       ├── ai/              # Provider-agnostic AI + deterministic fallback assistant
│       └── demo/            # Fictional 28-seller booking platform dataset & 7 scenarios
└── tests/
    ├── unit/                # Pure logic unit tests
    ├── integration/         # Database, ingestion, RBAC, tenant isolation tests
    └── e2e/                 # Playwright end-to-end journeys A–I
```
