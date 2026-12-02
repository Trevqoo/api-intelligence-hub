# API Intelligence Hub — Known Issues & Environment Notes

**Last Updated:** 2026-11-24

## Environment & Capability Boundaries (Transparent Disclosure)
1. **Local PostgreSQL without Docker:** The host Windows environment does not have Docker or native PostgreSQL installed. Local development and automated testing run on real PostgreSQL via `@electric-sql/pglite` + `@electric-sql/pglite-socket` (`127.0.0.1:5433`), persisted under `data/pgdata/`. Full production `Dockerfile` and `docker-compose.yml` (PostgreSQL 16) are provided and share the exact same Drizzle PostgreSQL schema.
2. **External AI Keys & SMTP:** No `GEMINI_API_KEY`, `OPENAI_API_KEY`, or external `SMTP_HOST` credentials are preconfigured in this workspace.
   - The AI Intelligence Assistant runs on its verified deterministic telemetry engine out of the box and seamlessly upgrades to configured Gemini models when `AI_PROVIDER=gemini`, `GEMINI_API_KEY`, and `AI_MODEL` are supplied.
   - Email verification and password reset links are surfaced in a clearly labeled local-dev preview banner when `SMTP_HOST` is unset so registration and recovery remain end-to-end verifiable.
3. **External Cloud Log Connectors:** CSV, JSON, JSONL uploads, Authenticated Webhook ingestion, and the Synthetic Sample Generator are fully implemented and tested. AWS CloudWatch, Google Cloud Logging, Datadog, Grafana Loki, Elastic, and OpenTelemetry are explicitly displayed with status `Unsupported` until an authorized cloud exporter is deployed.
4. **Policy Enforcement & Billing:** Policy simulations run in a local historical evaluator against stored events and never block external traffic or auto-suspend customers. Commercial billing metadata is modeled in PostgreSQL without invented subscription pricing or live payment collection.

## Resolved Defects During Development & Phase 2 UX Audit
- **Overview Dual-Axis Chart Scaling:** Removed `p95Ms` (ms) from the Error Rate (%) / Security Events chart and gave it a dedicated millisecond chart in Technical Mode, with clear legends and units on all charts.
- **Complete French Localization Audit:** Eliminated all English leaks across Overview, Evidence SidePanel, Sellers Directory, Seller Profile (all 10 tabs including Health Analytics & Notes), Health Center, Alerts, Event Explorer, Policies, Analytics BI, AI Assistant, and Homepage.
- **Non-Technical Clarity & Accessibility:** Added default `Mode Clair` (Business View) vs `Mode Technique` switcher, 3-step Guided Demo Walkthrough, custom SVG illustrations, animated `HealthScoreRing`, Visual Alert Proof Cards (tucking raw JSON behind an optional toggle), live interactive Policy Threshold Playground, visual AI Starter Cards with inline progress bars and deep-link buttons, and `Ctrl+K` Command Palette.
- **Layout & Z-Index Fixes:** Eliminated 10-tab horizontal scrollbar on Seller Profile via `6 primary tabs + More dropdown`; raised `Modal` (`z-[100]`) and `SidePanel` (`z-[90]`) above `ToastProvider` (`z-[70]`); streamlined desktop Marketing header to 5 links; resolved French `?` orphan wrapping on Homepage alert preview card.
- **Playwright & Browser QA Fixes:** Resolved strict-mode duplicate link accessible names on Seller Directory rows, ranked Seller results ahead of Alerts in Command Palette, mapped exact detector evidence keys (`observed24h`, `baselineDaily`, `multiplier`, `p95LatencyMs`, `thresholdMs`, `dailyQuota`) in `VisualEvidenceCard`.

## Open Blocking Issues
*None.*
