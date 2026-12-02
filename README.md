<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./public/brand/logo-horizontal-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="./public/brand/logo-horizontal-light.png" />
  <img alt="API Intelligence Hub" src="./public/brand/logo-horizontal-light.png" height="56" />
</picture>

<br /><br />

# API Intelligence Hub

**Enterprise-Grade B2B SaaS Platform for API Observability, Seller Intelligence, Behavioral Anomaly Detection & Policy Simulation**

<p>
  <a href="https://api-intelligence-hub.netlify.app"><img src="https://img.shields.io/badge/Live_Platform-api--intelligence--hub.netlify.app-0F172A?style=for-the-badge&logo=netlify&logoColor=00C7B7" alt="Live Platform" /></a>
  <a href="https://github.com/Trevqoo/api-intelligence-hub/actions/workflows/ci.yml"><img src="https://github.com/Trevqoo/api-intelligence-hub/actions/workflows/ci.yml/badge.svg" alt="CI Status" /></a>
  <a href="https://api-intelligence-hub.netlify.app/demo"><img src="https://img.shields.io/badge/Interactive_Demo-Zero_Signup-2563EB?style=for-the-badge" alt="Interactive Demo" /></a>
  <img src="https://img.shields.io/badge/Languages-EN%20|%20FR-7C3AED?style=for-the-badge" alt="Bilingual EN FR" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-16A34A?style=for-the-badge" alt="MIT License" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/PostgreSQL_16-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 16" />
  <img src="https://img.shields.io/badge/Drizzle_ORM-C5F74F?style=flat-square&logo=drizzle&logoColor=black" alt="Drizzle ORM" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white" alt="Playwright" />
</p>

</div>

---

## Live Platform Preview

<p align="center">
  <a href="https://api-intelligence-hub.netlify.app/demo">
    <img src="./docs/assets/interactive-demo-dashboard.png" alt="API Intelligence Hub — Interactive Observability Dashboard" width="100%" />
  </a>
</p>

<details>
<summary>View Public Landing & Telemetry Pipeline Preview</summary>
<br />
<img src="./docs/assets/platform-home.png" alt="API Intelligence Hub — Landing & Telemetry Pipeline" width="100%" />
</details>

---

## Overview

**API Intelligence Hub** is a bilingual (`en` default, `fr` secondary) multi-tenant B2B SaaS platform built for SaaS Operations, Partner Connectivity, and Engineering teams to monitor API health per seller/partner, detect behavioral anomalies before outages escalate, simulate quota & rate-limit policy changes on real historical telemetry, and investigate incidents with evidence-backed AI assistance.

- **Live Production App:** [api-intelligence-hub.netlify.app](https://api-intelligence-hub.netlify.app)
- **Zero-Signup Interactive Sandbox:** [api-intelligence-hub.netlify.app/demo](https://api-intelligence-hub.netlify.app/demo) *(28 sellers, 14 API consumers, 7 switchable operational scenarios & instant Reset Demo)*

---

## System Architecture

```mermaid
flowchart LR
    ING["Data Ingestion\nCSV / JSON / JSONL Upload\nAuthenticated Webhook\n(Bearer + Replay Guard)"] --> PIPE["Telemetry Pipeline\nSecret Redaction\nDeterministic Dedupe\n14-Category Rules"]
    PIPE --> DB["PostgreSQL 16 + Drizzle\n32 Multi-Tenant Tables\nStrict Org Isolation & RBAC"]
    DB --> HEALTH["Seller Health Engine\n8 Explicit Statuses\nExplainable 0-100 Score"]
    DB --> ANOM["Hybrid Anomaly Detector\nRolling Baseline + Rules\n5-Part Bilingual Alerts"]
    DB --> SIM["Historical Policy Simulator\n11 Policy Types · Versioning\nApproval & Rollback"]
    DB --> AI["Evidence-Backed AI Copilot\nGemini / Deterministic Fallback\nPrompt-Injection Defense"]
    HEALTH & ANOM & SIM & AI --> UI["Next.js App Router UI\nEN/FR · Light/Dark · Recharts\nPublic Site + /demo + App"]
```

---

## Key Capabilities

- **Original Brand System:** Canonical transparent SVG + exported PNG identity assets (`public/brand/*`) with `/brand` optical scale verification.
- **Public Marketing Website:** Bilingual (`/`, `/product`, `/features`, `/solutions`, `/how-it-works`, `/security`, `/docs`, `/contact`, `/privacy`, `/legal`) with interactive telemetry pipeline & policy preview.
- **Isolated Public Interactive Demo (`/demo`):** Zero-signup booking & experience-management sandbox with 28 fictional sellers, 14 API consumers, 7 switchable scenarios, interactive Recharts visualizations, temporary notes, policy simulations, and instant **Reset Demo**.
- **Authentication, Multi-Tenancy & RBAC:** Salted `scrypt` passwords, SHA-256 hashed opaque `HttpOnly` sessions, email verification, password reset, 6-step onboarding, 5 RBAC roles, team invitations, and strict PostgreSQL tenant isolation (`403` cross-org enforcement).
- **Data Ingestion Engine:** CSV, JSON, JSONL upload + Authenticated Webhook (`/api/ingest/webhook` with Bearer secret & replay protection) + automatic secret redaction + deterministic deduplication + 14-category editable classification rules.
- **Seller API Intelligence & Health Center:** 8 explicit seller statuses (never assuming inactive when telemetry is absent), multi-tab seller profiles with plain-language interpretations, and explainable 0–100 health scores with `Insufficient Data` guards.
- **Hybrid Anomaly Detection & Investigations:** Rolling baseline + rule-based anomaly detection, 5-part plain-language alert explanations, 6 investigation statuses, persistent internal notes, and audit trails.
- **Historical Policy & Quota Simulator:** Local policy evaluator computing exact historical impact across stored events with versioning, human approval workflow, and rollback planning.
- **Evidence-Backed AI Assistant:** Provider-agnostic (`deterministic` built-in fallback requiring zero API keys, plus optional Gemini/OpenAI configuration), prompt-injection defense, and bilingual EN/FR responses.

---

## Local Setup (Zero Docker Required)

```bash
npm install
npm run db:server   # Starts persistent local PostgreSQL wire server (PGlite) on 127.0.0.1:5433
npm run db:push     # Creates all 32 PostgreSQL tables & indexes
npm run build
npm run start       # Runs on http://127.0.0.1:3090
```

## Production Setup (Docker Compose + PostgreSQL 16)

```bash
docker compose up --build
```

## Verification & Automated Tests

```bash
npm run typecheck         # TypeScript strict check
npm run lint              # ESLint 9 + Next.js core-web-vitals
npm run test              # Vitest unit + PostgreSQL integration suite
npm run test:e2e          # Playwright end-to-end Journeys A-I
```

---

## Documentation

- [Architecture Specification](./ARCHITECTURE.md)
- [Project Milestone & Production Status](./PROJECT_STATUS.md)
- [Automated Test Report](./TEST_REPORT.md)
- [Changelog](./CHANGELOG.md)
- [Known Issues & Transparency Log](./KNOWN_ISSUES.md)
