# API Intelligence Hub — Test Report

## Phase 2 UX Excellence & Complete End-to-End Verification (2026-11-24)

### 1. Code Integrity & Production Build
- **TypeScript (`npm run typecheck`):** PASS — 0 errors across all 75 routes and domain libraries.
- **ESLint (`npm run lint`):** PASS — 0 errors, 0 warnings.
- **Production Build (`npm run build`):** PASS — Next.js 16.4.6 Turbopack compiled and built all 75 routes cleanly.
- **Database (`npm run db:push`):** PASS — 32 PostgreSQL tables created and verified on persistent local PostgreSQL wire server (`127.0.0.1:5433`).

### 2. Automated Unit & PostgreSQL Integration Tests (`npm run test` — Vitest)
- **Result:** **6/6 test files passed, 18/18 tests passed**:
  - `tests/unit/brand-and-i18n.test.ts` (3/3): All 10 canonical SVGs (zero embedded white box), 9 exported PNGs, 100% EN/FR translation key parity across all 5 namespaces.
  - `tests/unit/auth-and-rbac.test.ts` (4/4): Salted scrypt hashing, password strength rules, SHA-256 token hashing, 5-role RBAC permission matrix.
  - `tests/unit/domain-engines.test.ts` (8/8): Endpoint templating, secret redaction, CSV/JSON/JSONL parsing, 14-category classification + unclassified fallback, Health Score + Insufficient Data (<20 req), Unknown Activity guard, anomaly detection, RPM policy simulation, AI prompt-injection sanitization & EN/FR fallback, 28-seller / 7-scenario demo sandbox reset.
  - `tests/integration/auth-and-tenancy.test.ts` (1/1): Real PostgreSQL multi-tenant session & membership isolation.
  - `tests/integration/ingestion-and-workspace.test.ts` (1/1): Real PostgreSQL ingestion, secret redaction, 100% deduplication on re-upload, consumer vs. seller separation, and automatic anomaly/alert generation.
  - `tests/integration/webhook-and-policy.test.ts` (1/1): Real PostgreSQL SHA-256 webhook secret storage and exact RPM simulation calculation.

### 3. Automated End-to-End Tests (`npm run test:e2e` — Playwright)
- **Result:** **5/5 suites passed covering User Journeys A–J**:
  - **Journey A & I:** Homepage → French switch → Features exploration → English switch → Demo entry.
  - **Journey G:** Public Demo without login → Scenario switching (`Authentication Problems`) → Seller Directory & Profile (`Riviera Boat Charters`) → Temporary demo note → Reset Demo verification.
  - **Journeys B, C, D, E, F, I:** Account registration → Email verification → 6-step onboarding → Organization creation → CSV log upload & starter dataset → Event Explorer → Seller search & profile tabs → Alert investigation note & status transition persisted across page reload → Historical Policy Simulation & draft policy creation → Bilingual AI Assistant & dashboard EN/FR switching.
  - **Journey H (Security):** Unauthenticated `/api/workspace/state` rejected with HTTP `401`; cross-organization state read, organization switch, and member listing between two independent tenants rejected with HTTP `403`, while own organization returned `200`.
  - **Journey J (UX Polish, Visual Proofs, Dual-Mode & Zero FR Leaks):** Homepage interactive Before/After illustration toggle → `/demo` Business View (Mode Clair) & Technical View (Mode Technique) toggle + 3-Step Interactive Walkthrough → `Ctrl+K` Command Palette search & seller jump → Seller Profile `More` dropdown without horizontal scrolling → Alerts Visual Comparison Bar & collapsible JSON toggle → Policies Interactive Threshold Preview → Full French audit confirming zero English leaks across Overview, Evidence Drawer, Seller Health, Policies, and AI Copilot.

### 4. Live Browser Visual & Functional Verification (`http://127.0.0.1:3090`)
- Verified Desktop (`1440×900`) and Mobile (`390×844`), Light and Dark modes, English and French locales across `/`, `/demo`, `/demo/sellers`, `/demo/sellers/ds_04`, `/demo/alerts`, `/demo/policies`, and `/demo/ai` with zero browser console errors and zero HTTP `>= 400` responses.
- Confirmed fixed dual-axis Error Rate (%) + Auth/Rate Events scaling, dedicated P50/P95 Latency chart (ms) in Technical Mode, crisp custom SVG illustrations, animated `HealthScoreRing`, zero tab scrollbar overflow on Seller Profile, visual Alert Proof Cards, interactive Policy Threshold slider + cutoff line, AI Diagnostic Starter Cards + visual evidence bars + action links, `Ctrl+K` Command Palette, and zero horizontal overflow on Mobile `390px` (`scrollWidth = 383 <= 390`).
