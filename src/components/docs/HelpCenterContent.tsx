'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  BookOpen,
  Code2,
  Search,
  Compass,
  Settings,
  Briefcase,
  Headphones,
  Shield,
  Terminal,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { Tabs } from '@/components/ui/Tabs';
import { SearchInput } from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

interface GuideItem {
  id: string;
  section: 'business' | 'technical';
  tag: string;
  titleEn: string;
  titleFr: string;
  summaryEn: string;
  summaryFr: string;
  bodyEn: string[];
  bodyFr: string[];
  codeSample?: string;
}

type RolePersona = 'executive' | 'support' | 'security' | 'engineering';

const ROLE_PLAYBOOKS: Record<
  RolePersona,
  {
    icon: React.ComponentType<{ className?: string }>;
    labelEn: string;
    labelFr: string;
    descEn: string;
    descFr: string;
    steps: Array<{ titleEn: string; titleFr: string; hintEn: string; hintFr: string; path: string }>;
  }
> = {
  executive: {
    icon: Briefcase,
    labelEn: 'Leadership & Business',
    labelFr: 'Direction & Métier',
    descEn: 'Understand overall platform reliability, partner adoption, and risks in 60 seconds without technical jargon.',
    descFr: 'Comprenez la fiabilité globale, l’adoption des partenaires et les risques en 60 secondes sans jargon technique.',
    steps: [
      {
        titleEn: 'Stay in Business View (Mode Clair)',
        titleFr: 'Restez en Mode Clair sur le tableau de bord',
        hintEn: 'Check the animated 0–100 Health Score ring and the 4 plain-language status cards.',
        hintFr: 'Consultez la jauge de santé 0–100 et les 4 indicateurs traduits en langage courant.',
        path: '',
      },
      {
        titleEn: 'Ask the AI Copilot for an Executive Brief',
        titleFr: 'Demandez une synthèse Direction à l’Assistant IA',
        hintEn: 'Click "Executive Brief" for a verified summary ready to share in leadership reviews.',
        hintFr: 'Cliquez sur « Synthèse pour la direction » pour un résumé chiffré prêt à partager.',
        path: '/ai',
      },
      {
        titleEn: 'Download Monthly Reports',
        titleFr: 'Téléchargez les rapports prêts à diffuser',
        hintEn: 'Export Markdown executive summaries or CSV seller directories in one click.',
        hintFr: 'Exportez des synthèses Markdown ou l’annuaire CSV des vendeurs en un clic.',
        path: '/reports',
      },
    ],
  },
  support: {
    icon: Headphones,
    labelEn: 'Customer Success & Support',
    labelFr: 'Relation Client & Support',
    descEn: 'Help partners quickly when an integration fails, slows down, or approaches its daily quota.',
    descFr: 'Accompagnez rapidement vos partenaires lorsqu’une intégration échoue, ralentit ou approche de son quota.',
    steps: [
      {
        titleEn: 'Search Any Seller Instantly (Ctrl+K)',
        titleFr: 'Retrouvez un vendeur en 1 seconde (Ctrl+K)',
        hintEn: 'Open their profile to read the plain-language business interpretation and quota bar.',
        hintFr: 'Ouvrez sa fiche pour lire l’interprétation métier claire et sa jauge de quota.',
        path: '/sellers',
      },
      {
        titleEn: 'Read the 5-Part Alert Explanation',
        titleFr: 'Lisez l’alerte expliquée en 5 points',
        hintEn: 'See what happened, visual Observed-vs-Baseline proof, possible causes, and recommended partner outreach.',
        hintFr: 'Visualisez la comparaison Observé vs. Habitude, les causes possibles et l’action à mener.',
        path: '/alerts',
      },
      {
        titleEn: 'Record Shared Team Notes',
        titleFr: 'Consignez vos échanges dans les notes partagées',
        hintEn: 'Keep Support, Engineering, and Security aligned with timestamped notes on each seller or alert.',
        hintFr: 'Gardez Support, Ingénierie et Sécurité synchronisés avec des notes horodatées.',
        path: '/alerts',
      },
    ],
  },
  security: {
    icon: Shield,
    labelEn: 'Security & Risk',
    labelFr: 'Sécurité & Risques',
    descEn: 'Monitor authentication bursts, bulk data exports, RBAC access, and GDPR data retention.',
    descFr: 'Surveillez les pics d’échecs 401/403, les exports massifs, les rôles RBAC et la rétention RGPD.',
    steps: [
      {
        titleEn: 'Triage High-Severity Alerts',
        titleFr: 'Traitez les alertes critiques et élevées',
        hintEn: 'Inspect visual evidence, jump directly to filtered events, and update investigation status.',
        hintFr: 'Examinez les preuves visuelles, ouvrez les événements liés et mettez à jour le statut.',
        path: '/alerts',
      },
      {
        titleEn: 'Configure Team Roles & GDPR Retention',
        titleFr: 'Paramétrez les rôles RBAC et la rétention RGPD',
        hintEn: 'In Settings, set your retention window, invite analysts with least-privilege roles, and review the Audit Trail.',
        hintFr: 'Dans Paramètres, réglez la durée de rétention, appliquez le moindre privilège et consultez le journal d’audit.',
        path: '/settings',
      },
      {
        titleEn: 'Simulate Rate-Limit & Export Guards',
        titleFr: 'Simulez vos règles de protection avant validation',
        hintEn: 'Slide the interactive threshold preview and run exact historical simulations before approving.',
        hintFr: 'Déplacez le curseur interactif puis lancez la simulation historique exacte avant approbation.',
        path: '/policies',
      },
    ],
  },
  engineering: {
    icon: Terminal,
    labelEn: 'Engineering & DevOps',
    labelFr: 'Ingénierie & DevOps',
    descEn: 'Connect real API log streams, monitor P50/P95/P99 latency, and customize classification rules.',
    descFr: 'Connectez vos flux de logs API réels, suivez les latences P50/P95/P99 et adaptez vos règles de classification.',
    steps: [
      {
        titleEn: 'Connect CSV/JSONL or Authenticated Webhook',
        titleFr: 'Connectez vos imports ou un Webhook authentifié',
        hintEn: 'Generate a scoped Bearer secret in Data Ingestion; secrets in query strings are auto-redacted.',
        hintFr: 'Générez un secret Bearer dédié dans Ingestion ; les jetons d’URL sont masqués automatiquement.',
        path: '/ingestion',
      },
      {
        titleEn: 'Switch Overview to Technical View',
        titleFr: 'Basculez le tableau de bord en Mode Technique',
        hintEn: 'Inspect dedicated millisecond latency curves (P50/P95), category volume, and endpoint error rates.',
        hintFr: 'Consultez les courbes de latence en millisecondes (P50/P95), les catégories et les endpoints.',
        path: '',
      },
      {
        titleEn: 'Inspect Raw Events & Technical JSON',
        titleFr: 'Explorez les événements bruts et le JSON technique',
        hintEn: 'Filter normalized events by HTTP status, category, or correlation ID and export clean JSON.',
        hintFr: 'Filtrez les appels par code HTTP, catégorie ou identifiant et exportez en JSON.',
        path: '/events',
      },
    ],
  },
};

function buildGuides(appOrigin: string): GuideItem[] {
  return [
    {
      id: 'getting-started',
      section: 'business',
      tag: '01',
      titleEn: 'Getting Started in 5 Minutes',
      titleFr: 'Premiers pas en 5 minutes',
      summaryEn: 'Understand your workspace immediately without writing a single line of code.',
      summaryFr: 'Prenez en main votre espace immédiatement sans écrire une seule ligne de code.',
      bodyEn: [
        'API Intelligence Hub turns technical API request records into clear seller profiles, animated health gauges, and plain-language alerts.',
        'Start in Business View (Mode Clair) to read the 0–100 Health Score ring and 4 simple status indicators, or switch to Technical View anytime for P50/P95 latency charts and endpoints.',
        'Press Ctrl+K (or click Search in the top bar) from any screen to jump immediately to a seller, an open alert, or any module.',
      ],
      bodyFr: [
        'API Intelligence Hub transforme vos journaux techniques d’appels API en fiches vendeurs lisibles, jauges de santé animées et alertes expliquées simplement.',
        'Commencez en Mode Clair pour consulter le score de santé 0–100 et les 4 indicateurs métier, ou basculez à tout moment en Mode Technique pour les latences P50/P95 et les endpoints.',
        'Appuyez sur Ctrl+K (ou cliquez sur Rechercher en haut) depuis n’importe quelle page pour ouvrir instantanément un vendeur, une alerte ou un module.',
      ],
    },
    {
      id: 'settings-guide',
      section: 'business',
      tag: '02',
      titleEn: 'How to Configure Settings (Step by Step)',
      titleFr: 'Guide complet des Paramètres (Que faire ?)',
      summaryEn: 'Exactly what every organization administrator should set up inside Settings and Profile.',
      summaryFr: 'Exactement ce que chaque administrateur d’entreprise doit configurer dans Paramètres et Profil.',
      bodyEn: [
        '1. General & Retention tab: Verify your Organization Name and choose your GDPR log retention window (e.g., 90 or 180 days). Use Export GDPR Bundle for audits or Purge Expired Events to remove records older than your window.',
        '2. Team & Invitations tab: Invite colleagues by work email and assign least-privilege roles (Org Admin for configuration, Security Analyst for alerts/policies, Technical Analyst for ingestion, Customer Success for sellers, Read-Only Viewer for executives).',
        '3. Notifications tab: Add Slack webhooks, email distribution lists, or custom webhooks with storm-throttling (e.g., 15 min) so teams are alerted without noise.',
        '4. Plan & Quotas + Audit Log tabs: Review workspace event quotas and verify every sensitive action (sign-ins, invites, role changes, purges) in the timestamped Audit Log.',
        '5. Profile & Security page: Update your display name, rotate your password regularly, and revoke any unrecognized active sessions in one click.',
      ],
      bodyFr: [
        '1. Onglet Général & Rétention : vérifiez le nom de votre organisation et définissez la durée de conservation RGPD (ex. 90 ou 180 jours). Exportez un pack RGPD pour vos audits ou purgez les événements expirés.',
        '2. Onglet Équipe & Invitations : invitez vos collègues par e-mail professionnel en appliquant le moindre privilège (Administrateur pour la config, Analyste Sécurité pour les alertes/politiques, Analyste Technique pour l’ingestion, Succès Client pour les vendeurs, Lecteur Seul pour la direction).',
        '3. Onglet Notifications : ajoutez vos canaux Slack, listes e-mail ou webhooks avec anti-tempête (ex. 15 min) pour recevoir les alertes critiques sans saturation.',
        '4. Onglets Offre & Quotas et Journal d’audit : consultez les limites de l’espace et vérifiez chaque action sensible (connexions, invitations, approbations, purges) dans l’historique horodaté.',
        '5. Page Profil & Sécurité : mettez à jour votre nom, renouvelez votre mot de passe et révoquez à distance toute session active non reconnue.',
      ],
    },
    {
      id: 'connecting-sources',
      section: 'business',
      tag: '03',
      titleEn: 'Connecting Your Real API Data',
      titleFr: 'Connecter vos vraies données API',
      summaryEn: 'Upload CSV/JSON/JSONL exports or activate an authenticated real-time webhook.',
      summaryFr: 'Importez vos fichiers CSV/JSON/JSONL ou activez un webhook authentifié en temps réel.',
      bodyEn: [
        'Open Dashboard → Data Ingestion. For a fast start, upload a CSV, JSON, or JSONL log export (or click Load Starter Sample Dataset to test on realistic booking traffic).',
        'For continuous enterprise monitoring, switch to the Authenticated Webhook tab, create a named source, copy the one-time Bearer secret, and point your API gateway or log forwarder to POST /api/ingest/webhook.',
        'Every event is validated, deduplicated, classified into 14 business categories, and automatically stripped of API keys, Bearer tokens, and passwords before storage.',
      ],
      bodyFr: [
        'Ouvrez Tableau de bord → Ingestion. Pour démarrer rapidement, importez un export CSV, JSON ou JSONL (ou chargez le jeu de données d’exemple pour tester immédiatement).',
        'Pour une supervision continue en entreprise, ouvrez l’onglet Webhook authentifié, créez une source, copiez le secret Bearer affiché une seule fois, puis dirigez votre passerelle API vers POST /api/ingest/webhook.',
        'Chaque événement est validé, dédupliqué, classifié en 14 catégories métier et automatiquement expurgé des clés API, jetons Bearer et mots de passe avant stockage.',
      ],
    },
    {
      id: 'seller-monitoring',
      section: 'business',
      tag: '04',
      titleEn: 'Seller & Partner Intelligence',
      titleFr: 'Surveillance des vendeurs et partenaires',
      summaryEn: 'Differentiate active integrations, quota warnings, anomalies, and unknown telemetry.',
      summaryFr: 'Distinguez les intégrations actives, alertes de quota, anomalies et absences de télémétrie.',
      bodyEn: [
        'Every seller displays one of eight explicit statuses: No API Access, Credentials Issued, Active, Inactive, Approaching Quota, Anomaly Detected, Suspended, or Unknown Activity.',
        'If telemetry is missing for a seller, the platform marks Unknown Activity rather than wrongly assuming the seller is inactive.',
        'Open any seller profile to read its plain-language business interpretation, visual quota bar, animated Health Score ring, alerts, and shared notes.',
      ],
      bodyFr: [
        'Chaque vendeur dispose d’un statut précis parmi huit états : Sans accès API, Identifiants émis, Actif, Inactif, Quota presque atteint, Anomalie détectée, Suspendu ou Activité inconnue.',
        'Lorsque la télémétrie est absente pour un vendeur, la plateforme indique « Activité inconnue » sans jamais présumer à tort qu’il est inactif.',
        'Ouvrez la fiche d’un vendeur pour lire l’interprétation métier, la barre de quota, la jauge de santé animée, les alertes et les notes partagées.',
      ],
    },
    {
      id: 'understanding-alerts',
      section: 'business',
      tag: '05',
      titleEn: 'Understanding Alerts & Visual Proofs',
      titleFr: 'Comprendre les alertes et les preuves visuelles',
      summaryEn: 'Every alert answers five practical questions with clear Observed-vs-Baseline proof.',
      summaryFr: 'Chaque alerte répond à cinq questions concrètes avec preuves visuelles Observé vs. Habitude.',
      bodyEn: [
        'Alerts always explain: (1) What happened, (2) Why it was detected, (3) Visual proof comparing observed volume against normal baseline with clickable event chips, (4) Possible causes, and (5) Recommended next actions.',
        'Anomalies highlight measurable technical shifts (such as an availability polling spike or 401 burst) and never claim fraud or software copying without human investigation.',
      ],
      bodyFr: [
        'Chaque alerte explique : (1) Que s’est-il passé, (2) Pourquoi cette détection, (3) Des preuves visuelles comparant le volume observé à l’habitude avec des puces d’événements cliquables, (4) Les causes possibles et (5) Les actions recommandées.',
        'Les anomalies signalent un écart technique mesuré (pic de disponibilités, rafale d’erreurs 401) et n’affirment jamais une fraude sans vérification humaine.',
      ],
    },
    {
      id: 'policy-management',
      section: 'business',
      tag: '06',
      titleEn: 'Policy Simulator & Safe Governance',
      titleFr: 'Simulateur de politiques et gouvernance sûre',
      summaryEn: 'Preview thresholds interactively and simulate exact impact before approving any rule.',
      summaryFr: 'Testez vos seuils avec le curseur visuel et simulez l’impact historique avant validation.',
      bodyEn: [
        'Move the interactive threshold slider (or pick Strict / Balanced / Generous) to preview the red cutoff line against recent traffic.',
        'Click Simulate Against Historical Events to measure exact exceeded requests, impacted sellers/consumers, and disruption percentage.',
        'No external gateway is blocked automatically and AI never suspends customers; activating a local evaluator version always requires explicit human admin approval and a rollback plan.',
      ],
      bodyFr: [
        'Déplacez le curseur interactif (ou choisissez Strict / Équilibré / Souple) pour visualiser immédiatement la ligne rouge de coupure sur votre trafic récent.',
        'Cliquez sur Simuler sur les événements historiques pour mesurer le nombre exact de requêtes en dépassement, les vendeurs touchés et le taux de perturbation.',
        'Aucune passerelle externe n’est bloquée automatiquement et l’IA ne suspend jamais de client ; toute activation requiert une approbation humaine explicite et un plan de retour arrière.',
      ],
    },
    {
      id: 'api-health',
      section: 'business',
      tag: '07',
      titleEn: 'Explainable Health Score (0–100)',
      titleFr: 'Score de santé explicable (0–100)',
      summaryEn: 'Four transparent indicators and an explicit Insufficient Data safeguard.',
      summaryFr: 'Quatre indicateurs transparents et un garde-fou « Données insuffisantes ».',
      bodyEn: [
        'Health scores combine Request Success Rate (40%), P95 Latency (25%), Auth Reliability (20%), and Webhook Stability (15%).',
        'Whenever fewer than 20 requests exist in the period, the system displays Insufficient Data rather than inventing a misleading score.',
      ],
      bodyFr: [
        'Le score de santé associe Taux de succès (40 %), Latence P95 (25 %), Fiabilité d’authentification (20 %) et Stabilité des webhooks (15 %).',
        'Si moins de 20 requêtes existent sur la période, le système affiche « Données insuffisantes » au lieu d’inventer un score trompeur.',
      ],
    },
    {
      id: 'faq-guide',
      section: 'business',
      tag: '08',
      titleEn: 'Enterprise FAQ & Privacy',
      titleFr: 'FAQ Entreprise et confidentialité',
      summaryEn: 'Tenant isolation, bilingual UX, AI grounding, and demo safety.',
      summaryFr: 'Isolation multi-tenant, bilinguisme, fiabilité de l’IA et sécurité de la démo.',
      bodyEn: [
        'Is each company’s data strictly isolated? Yes — every organization query is scoped by organization_id in PostgreSQL and enforced server-side (cross-tenant access returns HTTP 403).',
        'Does the AI Assistant invent numbers? Never — every figure comes from deterministic tenant-scoped database queries with prompt-injection sanitization.',
        'Can demo actions affect real accounts? Never — the Demo Sandbox runs in a separate fictional booking workspace.',
      ],
      bodyFr: [
        'Les données de chaque entreprise sont-elles isolées ? Oui — chaque requête est filtrée par organization_id dans PostgreSQL côté serveur (tout accès croisé renvoie HTTP 403).',
        'L’Assistant IA invente-t-il des chiffres ? Jamais — tous les chiffres proviennent de calculs déterministes cloisonnés par organisation avec protection contre l’injection de prompt.',
        'La démo peut-elle toucher un vrai compte ? Jamais — le bac à sable démo est totalement séparé des espaces authentifiés.',
      ],
    },
    {
      id: 'tech-webhook',
      section: 'technical',
      tag: 'API',
      titleEn: 'Authenticated Webhook Ingestion API',
      titleFr: 'API Webhook d’ingestion authentifiée',
      summaryEn: 'POST normalized or raw API event batches with Bearer authentication and replay protection.',
      summaryFr: 'Envoyez des lots d’événements API par POST avec secret Bearer et protection anti-rejeu.',
      bodyEn: [
        'Create a Webhook Data Source inside Dashboard → Data Ingestion to generate a scoped ingestion secret. Only its prefix and SHA-256 hash are stored in PostgreSQL.',
        'Include X-AIH-Timestamp (Unix seconds within ±300s) and Authorization: Bearer <webhook_secret>.',
      ],
      bodyFr: [
        'Créez une source Webhook dans Tableau de bord → Ingestion pour générer un secret dédié. Seuls son préfixe et son empreinte SHA-256 sont stockés en base.',
        'Ajoutez les en-têtes X-AIH-Timestamp (secondes Unix à ±300 s) et Authorization: Bearer <webhook_secret>.',
      ],
      codeSample: `curl -X POST ${appOrigin}/api/ingest/webhook \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer aih_wh_..." \\
  -H "X-AIH-Source-Id: ds_..." \\
  -H "X-AIH-Timestamp: $(date +%s)" \\
  -d '{
    "events": [
      {
        "externalEventId": "evt_1001",
        "timestamp": "2026-11-24T14:22:00Z",
        "method": "GET",
        "path": "/v2/sellers/SLR-004/availability?date=2026-11-28",
        "status": 200,
        "durationMs": 134,
        "responseBytes": 14820,
        "consumerId": "ota_partner_01",
        "sellerId": "SLR-004"
      }
    ]
  }'`,
    },
    {
      id: 'tech-schema',
      section: 'technical',
      tag: 'DATA',
      titleEn: 'Normalized Event Contract & Automatic Secret Redaction',
      titleFr: 'Contrat d’événement normalisé et masquage automatique',
      summaryEn: 'Canonical fields accepted by CSV, JSON, JSONL, and Webhook pipelines.',
      summaryFr: 'Champs canoniques acceptés par les pipelines CSV, JSON, JSONL et Webhook.',
      bodyEn: [
        'Required fields: timestamp (ISO-8601), method (HTTP verb), path (URL path), status (100–599). Optional fields: durationMs, responseBytes, consumerId, consumerName, sellerId, sellerName, integrationId, environment, correlationId.',
        'Query string parameters matching token, key, api_key, secret, password, auth, or jwt are automatically replaced with [REDACTED] prior to hashing and storage.',
      ],
      bodyFr: [
        'Champs requis : timestamp (ISO-8601), method (verbe HTTP), path (chemin URL), status (100–599). Champs optionnels : durationMs, responseBytes, consumerId, consumerName, sellerId, sellerName, integrationId, environment, correlationId.',
        'Les paramètres d’URL contenant token, key, api_key, secret, password, auth ou jwt sont automatiquement remplacés par [REDACTED] avant calcul d’empreinte et stockage.',
      ],
      codeSample: `timestamp,method,path,status,durationMs,responseBytes,consumerId,sellerId,environment
2026-11-24T12:00:00Z,GET,/v2/sellers/SLR-004/availability,200,142,12400,ota_eu_01,SLR-004,production
2026-11-24T12:00:05Z,POST,/v2/reservations,201,218,3240,direct_web_04,SLR-004,production`,
    },
    {
      id: 'tech-rbac',
      section: 'technical',
      tag: 'SEC',
      titleEn: 'RBAC Permission Matrix & Multi-Tenant Isolation',
      titleFr: 'Matrice RBAC et isolation multi-tenant',
      summaryEn: 'Server-side authorization enforced on every organization API route.',
      summaryFr: 'Contrôle d’autorisation côté serveur appliqué sur chaque route d’organisation.',
      bodyEn: [
        'ORG_ADMIN: Full workspace settings, retention & GDPR purge, team invitations, policy approvals, rules, ingestion, alerts, notes.',
        'SECURITY_ANALYST: Alerts, anomaly scans, investigations, notes, events, policy simulation & drafts, AI assistant.',
        'TECHNICAL_ANALYST: Ingestion, classification rules, events, health, sellers, policy simulation, notes, AI assistant.',
        'CUSTOMER_SUCCESS: Sellers, health, alerts (acknowledge/notes), reports, AI assistant.',
        'READ_ONLY_VIEWER: Read-only access to dashboard, sellers, health, alerts, events, analytics, and reports.',
      ],
      bodyFr: [
        'ORG_ADMIN : Administration complète, rétention et purge RGPD, invitations, approbation des politiques, règles, ingestion, alertes et notes.',
        'SECURITY_ANALYST : Alertes, scans d’anomalies, enquêtes, notes, événements, simulations/brouillons de politiques et assistant IA.',
        'TECHNICAL_ANALYST : Ingestion, règles de classification, événements, santé, vendeurs, simulation, notes et assistant IA.',
        'CUSTOMER_SUCCESS : Vendeurs, santé, alertes (prise en compte/notes), rapports et assistant IA.',
        'READ_ONLY_VIEWER : Accès en lecture seule au tableau de bord, vendeurs, santé, alertes, événements, analyses et rapports.',
      ],
    },
    {
      id: 'tech-production',
      section: 'technical',
      tag: 'OPS',
      titleEn: 'Enterprise Production & Environment Variables',
      titleFr: 'Déploiement entreprise et variables d’environnement',
      summaryEn: 'Managed PostgreSQL, HTTPS Secure cookies, optional LLM provider, and SMTP delivery.',
      summaryFr: 'PostgreSQL managé, cookies HTTPS Secure, fournisseur IA optionnel et relais SMTP.',
      bodyEn: [
        'Database: Connects automatically to Managed PostgreSQL via NETLIFY_DB_URL (with automated SQL migrations in netlify/database/migrations/) or standard DATABASE_URL.',
        'Security: Set a 32+ byte random SESSION_SECRET and HTTPS NEXT_PUBLIC_APP_URL so HttpOnly + SameSite=Lax + Secure cookies are enforced automatically.',
        'Optional Integrations: Set AI_PROVIDER=gemini (or openai) + API key for generative phrasing on top of verified metrics, and configure SMTP_HOST/USER/PASS for automated email delivery.',
      ],
      bodyFr: [
        'Base de données : connexion automatique à PostgreSQL managé via NETLIFY_DB_URL (avec migrations SQL automatiques dans netlify/database/migrations/) ou DATABASE_URL standard.',
        'Sécurité : configurez un SESSION_SECRET aléatoire (32+ octets) et une URL HTTPS dans NEXT_PUBLIC_APP_URL pour activer automatiquement les cookies HttpOnly + SameSite=Lax + Secure.',
        'Options avancées : définissez AI_PROVIDER=gemini (ou openai) + clé API pour enrichir les synthèses vérifiées, et SMTP_HOST/USER/PASS pour l’envoi automatique d’e-mails.',
      ],
    },
  ];
}

export function HelpCenterContent() {
  const locale = useLocale();
  const isFr = locale === 'fr';
  const pathname = usePathname();
  const t = useTranslations('modules.docs');
  const [tab, setTab] = useState<'business' | 'technical'>('business');
  const [role, setRole] = useState<RolePersona>('executive');
  const [query, setQuery] = useState('');

  const isDashboard = pathname.startsWith('/dashboard');
  const isDemo = pathname.startsWith('/demo');
  const basePath = isDashboard ? '/dashboard' : isDemo ? '/demo' : '/demo';

  const appOrigin =
    process.env.NEXT_PUBLIC_APP_URL ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://api-intelligence-hub.netlify.app');

  const guides = buildGuides(appOrigin);

  const filtered = guides.filter((g) => {
    if (g.section !== tab) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    const text = isFr
      ? `${g.titleFr} ${g.summaryFr} ${g.bodyFr.join(' ')}`
      : `${g.titleEn} ${g.summaryEn} ${g.bodyEn.join(' ')}`;
    return text.toLowerCase().includes(q);
  });

  const activePlaybook = ROLE_PLAYBOOKS[role];

  const resolveHref = (subpath: string) => {
    if (!isDashboard && (subpath === '/settings' || subpath === '/ingestion')) {
      return '/auth/sign-up';
    }
    return `${basePath}${subpath}`;
  };

  return (
    <div className="space-y-8">
      {/* 4-Step Visual Quickstart Roadmap */}
      <Card className="border-blue-200/80 bg-gradient-to-r from-blue-50/70 via-white to-cyan-50/40 dark:border-blue-900/60 dark:from-[#0E1E45] dark:via-[#0B1733] dark:to-[#0C1D3D]">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#155DFC] dark:text-[#16D5F3]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[#155DFC] dark:text-[#16D5F3]">
              {isFr ? 'Parcours de prise en main rapide' : '5-Minute Quickstart Roadmap'}
            </span>
          </div>
          <CardTitle className="mt-1 text-lg">
            {isFr
              ? 'Comment utiliser API Intelligence Hub étape par étape'
              : 'How to get value from API Intelligence Hub step by step'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: '1',
                title: isFr ? 'Lire le Mode Clair' : 'Read Business View',
                desc: isFr
                  ? 'Consultez la jauge de santé 0–100 et les 4 indicateurs simples sur la vue d’ensemble.'
                  : 'Check the 0–100 Health Score ring and 4 plain-language indicators on Overview.',
                href: basePath,
                cta: isFr ? 'Ouvrir le tableau de bord' : 'Open Dashboard',
              },
              {
                num: '2',
                title: isFr ? 'Connecter vos logs' : 'Connect Your Logs',
                desc: isFr
                  ? 'Importez un CSV/JSON/JSONL ou activez un Webhook authentifié (secrets masqués).'
                  : 'Upload CSV/JSON/JSONL or configure an authenticated Webhook (auto-redacted).',
                href: isDashboard ? '/dashboard/ingestion' : '/auth/sign-up',
                cta: isDashboard
                  ? isFr
                    ? 'Aller à Ingestion'
                    : 'Go to Ingestion'
                  : isFr
                    ? 'Créer mon espace'
                    : 'Create Workspace',
              },
              {
                num: '3',
                title: isFr ? 'Régler vos Paramètres' : 'Configure Settings',
                desc: isFr
                  ? 'Invitez votre équipe (5 rôles RBAC), activez Slack/E-mail et fixez la rétention RGPD.'
                  : 'Invite your team (5 RBAC roles), add Slack/Email alerts, and set GDPR retention.',
                href: isDashboard ? '/dashboard/settings' : '/auth/sign-up',
                cta: isDashboard
                  ? isFr
                    ? 'Ouvrir Paramètres'
                    : 'Open Settings'
                  : isFr
                    ? 'Créer un compte admin'
                    : 'Create Admin Account',
              },
              {
                num: '4',
                title: isFr ? 'Agir sur les Alertes' : 'Act on Alerts & Policies',
                desc: isFr
                  ? 'Lisez les preuves visuelles Observé vs. Habitude et simulez vos quotas sans risque.'
                  : 'Review Observed-vs-Baseline visual proofs and simulate rate limits safely.',
                href: `${basePath}/alerts`,
                cta: isFr ? 'Voir les alertes' : 'Inspect Alerts',
              },
            ].map((step) => (
              <Link
                key={step.num}
                href={step.href}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 transition-all hover:border-[#155DFC] hover:shadow-sm dark:border-[#1D315C] dark:bg-[#08142E] dark:hover:border-[#16D5F3]"
              >
                <div>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#155DFC] text-xs font-bold text-white">
                    {step.num}
                  </span>
                  <p className="mt-2.5 text-sm font-semibold text-[#081A44] dark:text-white">{step.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{step.desc}</p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#155DFC] group-hover:underline dark:text-[#16D5F3]">
                  {step.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Interactive Role Selector: "Quel est votre rôle ?" */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">
                {isFr ? 'Parcours adapté à votre métier' : 'Playbook by Team Role'}
              </CardTitle>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {isFr
                  ? 'Sélectionnez votre profil pour voir les 3 actions essentielles à faire au quotidien.'
                  : 'Select your role to see the exact 3 daily workflows tailored to your responsibilities.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(ROLE_PLAYBOOKS) as RolePersona[]).map((key) => {
                const item = ROLE_PLAYBOOKS[key];
                const Icon = item.icon;
                const active = role === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRole(key)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                      active
                        ? 'bg-[#155DFC] text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-[#155DFC] dark:border-[#1D315C] dark:bg-[#08142E] dark:text-slate-300'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {isFr ? item.labelFr : item.labelEn}
                  </button>
                );
              })}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {isFr ? activePlaybook.descFr : activePlaybook.descEn}
          </p>
          <div className="grid gap-3 md:grid-cols-3">
            {activePlaybook.steps.map((s, idx) => (
              <Link
                key={idx}
                href={resolveHref(s.path)}
                className="group rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 transition-colors hover:border-[#155DFC] dark:border-[#1D315C] dark:bg-[#08142E] dark:hover:border-[#16D5F3]"
              >
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <p className="text-xs font-semibold text-[#081A44] group-hover:text-[#155DFC] dark:text-white dark:group-hover:text-[#16D5F3]">
                      {isFr ? s.titleFr : s.titleEn}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                      {isFr ? s.hintFr : s.hintEn}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Searchable Business & Technical Library */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs
          activeId={tab}
          onChange={(id) => setTab(id as 'business' | 'technical')}
          items={[
            { id: 'business', label: t('businessTab'), count: guides.filter((g) => g.section === 'business').length },
            { id: 'technical', label: t('technicalTab'), count: guides.filter((g) => g.section === 'technical').length },
          ]}
        />
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder={isFr ? 'Rechercher dans le guide (ex. Paramètres, RGPD, Webhook)…' : 'Search guides (e.g. Settings, GDPR, Webhook)…'}
          className="w-full sm:w-80"
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {filtered.map((item) => (
          <Card key={item.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Badge tone={item.id === 'settings-guide' ? 'emerald' : item.section === 'technical' ? 'cyan' : 'blue'}>
                  {item.id === 'settings-guide' ? (
                    <Settings className="h-3 w-3" />
                  ) : item.section === 'technical' ? (
                    <Code2 className="h-3 w-3" />
                  ) : (
                    <BookOpen className="h-3 w-3" />
                  )}
                  {item.tag}
                </Badge>
              </div>
              <CardTitle className="mt-2">{isFr ? item.titleFr : item.titleEn}</CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isFr ? item.summaryFr : item.summaryEn}
              </p>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {(isFr ? item.bodyFr : item.bodyEn).map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
              {item.codeSample ? (
                <pre className="mt-3 overflow-x-auto rounded-xl bg-[#081A44] p-3.5 font-mono text-xs text-cyan-200">
                  {item.codeSample}
                </pre>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-200 p-10 text-center dark:border-[#1D315C]">
          <Search className="h-6 w-6 text-slate-400" />
          <p className="mt-2 text-sm font-medium text-[#081A44] dark:text-white">
            {isFr ? 'Aucun article trouvé' : 'No documentation articles matched'}
          </p>
        </div>
      ) : null}
    </div>
  );
}
