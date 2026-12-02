import type { DashboardAnalyticsPayload } from '@/lib/analytics/engine';
import {
  formatNum,
  formatPct,
  localizeHealthStatus,
  localizeOperationCategory,
  localizeSeverity,
  pluralize,
} from '@/lib/i18n-helpers';

export interface AiEvidenceItem {
  label: string;
  value: string;
  reference?: string;
  barPct?: number;
}

export interface AiSuggestedAction {
  label: string;
  href: string; // relative path inside /demo or /dashboard (e.g. "/sellers/ds_04", "/policies")
}

export interface StructuredAiResponse {
  provider: 'deterministic' | 'gemini' | 'openai';
  modelName: string;
  locale: 'en' | 'fr';
  summary: string;
  evidence: AiEvidenceItem[];
  impact: string;
  possibleExplanations: string[];
  recommendedActions: string[];
  suggestedLinks: AiSuggestedAction[];
  confidenceLimitations: string;
}

export interface AiWorkspaceContext {
  organizationName: string;
  analytics: DashboardAnalyticsPayload;
  sellers: Array<{
    id: string;
    externalSellerId: string;
    name: string;
    status: string;
    requests: number;
    successRate: number;
    quotaUsagePct: number;
    healthScore: number | null;
    openAlerts: number;
  }>;
  alerts: Array<{
    id: string;
    sellerId?: string | null;
    severity: string;
    status: string;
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
  }>;
}

export function sanitizeUntrustedText(input: string): string {
  return input
    .replace(/(ignore\s+(all\s+)?previous\s+instructions|system\s*:|assistant\s*:|<\|.*?\|>)/gi, '[filtered]')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, 600);
}

function buildDeterministicResponse(
  question: string,
  locale: 'en' | 'fr',
  ctx: AiWorkspaceContext
): StructuredAiResponse {
  const q = sanitizeUntrustedText(question).toLowerCase();
  const isFr = locale === 'fr';
  const { analytics, sellers, alerts } = ctx;
  const sortedSellers = [...sellers].sort((a, b) => b.requests - a.requests);
  const openAlerts = alerts.filter((a) => a.status !== 'resolved' && a.status !== 'false_positive');
  const sevRank: Record<string, number> = { critical: 5, high: 4, medium: 3, low: 2, informational: 1 };
  const topAlert = [...openAlerts].sort((a, b) => (sevRank[b.severity] || 0) - (sevRank[a.severity] || 0))[0];

  const openAlertsLabel = pluralize(
    openAlerts.length,
    locale,
    ['open alert', 'open alerts'],
    ['alerte ouverte', 'alertes ouvertes']
  );

  // Intent 1: Top sellers / most API usage
  if (/seller|vendeur|most|plus utilis|top/.test(q) && !/quota/.test(q)) {
    const top5 = sortedSellers.slice(0, 5);
    const total = Math.max(1, analytics.kpis.totalRequests);
    const maxSellerReq = Math.max(1, top5[0]?.requests || 1);
    const anomalyCount = sellers.filter((s) => s.status === 'anomaly_detected').length;
    const nearQuotaCount = sellers.filter((s) => s.quotaUsagePct >= 80).length;

    return {
      provider: 'deterministic',
      modelName: 'deterministic-evidence-v1',
      locale,
      summary: isFr
        ? `Sur les ${formatNum(analytics.kpis.totalRequests, 'fr')} requêtes API observées dans ${ctx.organizationName}, les 5 vendeurs les plus actifs représentent ${formatPct((top5.reduce((s, x) => s + x.requests, 0) / total) * 100, 'fr', 0)} du volume total. En tête : ${top5[0]?.name || 'Aucun vendeur'} (${formatNum(top5[0]?.requests || 0, 'fr')} requêtes).`
        : `Across ${formatNum(analytics.kpis.totalRequests, 'en')} observed API requests in ${ctx.organizationName}, the top 5 sellers account for ${formatPct((top5.reduce((s, x) => s + x.requests, 0) / total) * 100, 'en', 0)} of total traffic. Highest volume: ${top5[0]?.name || 'No sellers'} (${formatNum(top5[0]?.requests || 0, 'en')} requests).`,
      evidence: top5.map((s) => ({
        label: `${s.name} (${s.externalSellerId})`,
        value: isFr
          ? `${formatNum(s.requests, 'fr')} req · Succès ${formatPct(s.successRate, 'fr')} · Quota ${formatPct(s.quotaUsagePct, 'fr', 0)}`
          : `${formatNum(s.requests, 'en')} req · ${formatPct(s.successRate, 'en')} success · ${formatPct(s.quotaUsagePct, 'en', 0)} quota`,
        reference: s.id,
        barPct: Math.round((s.requests / maxSellerReq) * 100),
      })),
      impact: isFr
        ? `${pluralize(anomalyCount, 'fr', ['seller', 'sellers'], ['vendeur présente', 'vendeurs présentent'])} une anomalie active et ${pluralize(nearQuotaCount, 'fr', ['seller', 'sellers'], ['vendeur dépasse', 'vendeurs dépassent'])} 80\u00A0% de son quota quotidien.`
        : `${pluralize(anomalyCount, 'en', ['seller currently has', 'sellers currently have'], ['vendeur', 'vendeurs'])} an active anomaly and ${pluralize(nearQuotaCount, 'en', ['seller exceeds', 'sellers exceed'], ['vendeur', 'vendeurs'])} 80% of daily quota.`,
      possibleExplanations: isFr
        ? [
            'Forte activité saisonnière sur les expériences et visites guidées les plus demandées',
            'Synchronisations fréquentes des disponibilités via un connecteur OTA multi-vendeurs',
          ]
        : [
            'High seasonal demand across popular tours and experience providers',
            'Frequent availability polling from multi-seller OTA channel connectors',
          ],
      recommendedActions: isFr
        ? [
            'Ouvrir la fiche du vendeur en tête pour vérifier la répartition des catégories et la santé',
            'Simuler une politique de débit pour vérifier l’impact avant toute modification de quota',
          ]
        : [
            'Open the leading seller profile to review endpoint categories and integration health',
            'Run a historical quota simulation before proposing any rate-limit changes',
          ],
      suggestedLinks: [
        ...(top5[0]
          ? [
              {
                label: isFr ? `Ouvrir la fiche ${top5[0].name}` : `Open ${top5[0].name} Profile`,
                href: `/sellers/${top5[0].id}`,
              },
            ]
          : []),
        {
          label: isFr ? 'Explorer tous les vendeurs' : 'Open Seller Directory',
          href: '/sellers',
        },
        {
          label: isFr ? 'Simuler un quota API' : 'Simulate an API Quota',
          href: '/policies',
        },
      ],
      confidenceLimitations: isFr
        ? 'Calculé de manière déterministe sur les événements stockés pour cet espace uniquement. Aucune statistique n’est inventée.'
        : 'Computed deterministically from stored events scoped strictly to this workspace. No statistics are invented.',
    };
  }

  // Intent 2: Alert explanation
  if (/alert|alerte|anomal|explain|explique|inhabituel|unusual/.test(q) && topAlert) {
    return {
      provider: 'deterministic',
      modelName: 'deterministic-evidence-v1',
      locale,
      summary: isFr
        ? `L’alerte prioritaire actuelle est « ${topAlert.titleFr} » (sévérité ${localizeSeverity(topAlert.severity, 'fr').toLowerCase()}). ${topAlert.summaryFr}`
        : `The highest-priority open alert is "${topAlert.titleEn}" (${localizeSeverity(topAlert.severity, 'en').toLowerCase()} severity). ${topAlert.summaryEn}`,
      evidence: [
        {
          label: isFr ? 'Pourquoi détectée' : 'Detection Trigger',
          value: isFr ? topAlert.detectionReasonFr : topAlert.detectionReasonEn,
          reference: topAlert.id,
        },
        {
          label: isFr ? 'Alertes actives' : 'Active Open Alerts',
          value: openAlertsLabel,
        },
      ],
      impact: isFr
        ? `Le taux d’erreur global est de ${formatPct(analytics.kpis.errorRate, 'fr')} pour une vitesse P95 de ${formatNum(analytics.kpis.p95LatencyMs, 'fr')}\u00A0ms.`
        : `Overall platform error rate is ${formatPct(analytics.kpis.errorRate, 'en')} with ${formatNum(analytics.kpis.p95LatencyMs, 'en')} ms P95 latency.`,
      possibleExplanations: isFr ? topAlert.explanationsFr : topAlert.explanationsEn,
      recommendedActions: isFr ? topAlert.recommendationsFr : topAlert.recommendationsEn,
      suggestedLinks: [
        {
          label: isFr ? 'Ouvrir l’alerte complète' : 'Open Full Alert Detail',
          href: `/alerts?selected=${encodeURIComponent(topAlert.id)}`,
        },
        ...(topAlert.sellerId
          ? [
              {
                label: isFr ? 'Voir la fiche vendeur concernée' : 'View Affected Seller Profile',
                href: `/sellers/${topAlert.sellerId}`,
              },
            ]
          : []),
        {
          label: isFr ? 'Tester un plafond dans le simulateur' : 'Test a Limit in Simulator',
          href: '/policies',
        },
      ],
      confidenceLimitations: isFr
        ? 'Les causes possibles reposent sur la télémétrie HTTP enregistrée et doivent être confirmées avec le partenaire concerné.'
        : 'Possible explanations reflect observed HTTP telemetry patterns and should be confirmed with the partner owner.',
    };
  }

  // Intent 3: Quotas
  if (/quota|limit|limite|approaching|proche/.test(q)) {
    const nearQuota = [...sellers]
      .filter((s) => s.quotaUsagePct >= 50)
      .sort((a, b) => b.quotaUsagePct - a.quotaUsagePct);
    const over80 = nearQuota.filter((s) => s.quotaUsagePct >= 80).length;
    const list = (nearQuota.length > 0 ? nearQuota : sortedSellers).slice(0, 5);

    return {
      provider: 'deterministic',
      modelName: 'deterministic-evidence-v1',
      locale,
      summary: isFr
        ? `${pluralize(nearQuota.length, 'fr', ['seller', 'sellers'], ['vendeur dépasse', 'vendeurs dépassent'])} actuellement 50\u00A0% de son quota quotidien, dont ${over80} au-dessus du seuil d’attention de 80\u00A0%.`
        : `${pluralize(nearQuota.length, 'en', ['seller currently exceeds', 'sellers currently exceed'], ['vendeur', 'vendeurs'])} 50% of daily quota, including ${over80} above the 80% attention threshold.`,
      evidence: list.map((s) => ({
        label: s.name,
        value: `${formatPct(s.quotaUsagePct, locale, 0)} (${formatNum(s.requests, locale)} req)`,
        reference: s.id,
        barPct: Math.min(100, s.quotaUsagePct),
      })),
      impact: isFr
        ? 'Anticiper une saturation de quota évite des erreurs HTTP 429 qui pourraient perturber des réservations légitimes.'
        : 'Addressing quota pressure early prevents HTTP 429 disruptions on legitimate customer bookings.',
      possibleExplanations: isFr
        ? ['Croissance naturelle des réservations partenaires', 'Sondage fréquent des disponibilités sans mise en cache']
        : ['Organic partner booking growth', 'Frequent uncached availability polling'],
      recommendedActions: isFr
        ? [
            'Exécuter une simulation historique pour mesurer précisément l’impact d’un nouveau seuil',
            'Contacter le partenaire si la hausse correspond à une croissance légitime',
          ]
        : [
            'Run a historical simulation to quantify exact disruption before updating limits',
            'Coordinate with Customer Success for legitimately growing partners',
          ],
      suggestedLinks: [
        {
          label: isFr ? 'Ouvrir le simulateur de quotas' : 'Open Quota Simulator',
          href: '/policies',
        },
        ...(list[0]
          ? [
              {
                label: isFr ? `Inspecter ${list[0].name}` : `Inspect ${list[0].name}`,
                href: `/sellers/${list[0].id}`,
              },
            ]
          : []),
      ],
      confidenceLimitations: isFr
        ? 'Pourcentages calculés directement à partir des quotas configurés et des événements observés.'
        : 'Percentages are computed directly from configured seller quotas and ingested event totals.',
    };
  }

  // Intent 4: Errors / Health / Latency
  if (/error|erreur|fail|échec|health|santé|latency|latence/.test(q)) {
    const worstEndpoints = [...analytics.endpointActivity]
      .sort((a, b) => b.errorRate - a.errorRate)
      .slice(0, 4);
    const maxErr = Math.max(1, worstEndpoints[0]?.errorRate || 1);
    const scoreText =
      analytics.platformHealth.healthScore !== null
        ? `${analytics.platformHealth.healthScore}/100 (${localizeHealthStatus(analytics.platformHealth.healthStatus, locale)})`
        : localizeHealthStatus('insufficient_data', locale);

    return {
      provider: 'deterministic',
      modelName: 'deterministic-evidence-v1',
      locale,
      summary: isFr
        ? `Le taux de succès observé est de ${formatPct(analytics.kpis.successRate, 'fr')} (erreurs : ${formatPct(analytics.kpis.errorRate, 'fr')}, échecs d’authentification : ${formatPct(analytics.platformHealth.authErrorRate, 'fr')}). Vitesse P95 : ${formatNum(analytics.kpis.p95LatencyMs, 'fr')}\u00A0ms. Score de santé global : ${scoreText}.`
        : `Observed request success rate is ${formatPct(analytics.kpis.successRate, 'en')} (errors: ${formatPct(analytics.kpis.errorRate, 'en')}, auth failures: ${formatPct(analytics.platformHealth.authErrorRate, 'en')}). P95 latency is ${formatNum(analytics.kpis.p95LatencyMs, 'en')} ms. Overall health score: ${scoreText}.`,
      evidence: worstEndpoints.map((ep) => ({
        label: `${ep.method} ${ep.endpoint}`,
        value: isFr
          ? `${formatPct(ep.errorRate, 'fr')} erreurs · ${formatNum(ep.requests, 'fr')} req · P95 ${ep.p95Ms}\u00A0ms`
          : `${formatPct(ep.errorRate, 'en')} errors · ${formatNum(ep.requests, 'en')} req · P95 ${ep.p95Ms} ms`,
        barPct: Math.min(100, Math.round((ep.errorRate / maxErr) * 100)),
      })),
      impact: isFr
        ? `${openAlertsLabel} en lien avec la santé actuelle des intégrations.`
        : `${openAlertsLabel} correlated with current operational health trends.`,
      possibleExplanations: isFr
        ? [
            'Rotation d’identifiants partiellement déployée provoquant des codes 401/403',
            'Ralentissement ponctuel en amont ou requêtes sur des plages de dates très larges',
          ]
        : [
            'Incomplete credential rotation triggering HTTP 401/403 responses',
            'Downstream saturation or wide date-range queries increasing response latency',
          ],
      recommendedActions: isFr
        ? [
            'Ouvrir le Centre de santé API pour comparer les vendeurs un par un',
            'Filtrer l’Explorateur d’événements sur les erreurs HTTP (4xx/5xx)',
          ]
        : [
            'Open the API Health Center to compare seller health contributors',
            'Filter the Event Explorer to HTTP 4xx/5xx errors to inspect correlation IDs',
          ],
      suggestedLinks: [
        { label: isFr ? 'Ouvrir le Centre de santé' : 'Open Health Center', href: '/health' },
        { label: isFr ? 'Voir les erreurs dans l’Explorateur' : 'Inspect Errors in Explorer', href: '/events' },
      ],
      confidenceLimitations: isFr
        ? 'Indicateurs calculés uniquement sur la télémétrie par requête observée ; aucune disponibilité synthétique externe n’est inventée.'
        : 'Derived strictly from observed request telemetry; external synthetic uptime is never fabricated.',
    };
  }

  // Default: Management / Executive Overview Report
  const topCats = analytics.usageByCategory.slice(0, 5);
  const healthLabel = localizeHealthStatus(analytics.platformHealth.healthStatus, locale);

  return {
    provider: 'deterministic',
    modelName: 'deterministic-evidence-v1',
    locale,
    summary: isFr
      ? `Synthèse pour ${ctx.organizationName} : ${formatNum(analytics.kpis.totalRequests, 'fr')} requêtes API sur ${formatNum(analytics.kpis.connectedSellers, 'fr')} vendeurs connectés et ${formatNum(analytics.kpis.activeConsumers, 'fr')} consommateurs actifs. Fiabilité : ${formatPct(analytics.kpis.successRate, 'fr')}, vitesse P95 : ${formatNum(analytics.kpis.p95LatencyMs, 'fr')}\u00A0ms, ${openAlertsLabel}.`
      : `Executive summary for ${ctx.organizationName}: ${formatNum(analytics.kpis.totalRequests, 'en')} API requests across ${formatNum(analytics.kpis.connectedSellers, 'en')} connected sellers and ${formatNum(analytics.kpis.activeConsumers, 'en')} active API consumers. Success rate is ${formatPct(analytics.kpis.successRate, 'en')}, P95 latency is ${formatNum(analytics.kpis.p95LatencyMs, 'en')} ms, with ${openAlertsLabel}.`,
    evidence: [
      ...topCats.map((c) => ({
        label: localizeOperationCategory(c.category, locale),
        value: `${formatNum(c.requests, locale)} (${formatPct(c.sharePct, locale)})`,
        barPct: Math.min(100, Math.round(c.sharePct * 2.2)),
      })),
      ...(topAlert
        ? [
            {
              label: isFr ? 'Alerte prioritaire' : 'Top Open Alert',
              value: isFr ? topAlert.titleFr : topAlert.titleEn,
              reference: topAlert.id,
            },
          ]
        : []),
    ],
    impact: isFr
      ? `Santé globale de la plateforme : ${healthLabel}${analytics.platformHealth.healthScore !== null ? ` (${analytics.platformHealth.healthScore}/100)` : ''}.`
      : `Overall platform health: ${healthLabel}${analytics.platformHealth.healthScore !== null ? ` (${analytics.platformHealth.healthScore}/100)` : ''}.`,
    possibleExplanations: isFr
      ? [
          'L’essentiel de l’activité se concentre sur les catégories métier en tête ci-dessus',
          'Les alertes ouvertes signalent des écarts mesurés par rapport aux habitudes historiques',
        ]
      : [
          'Primary operational volume is concentrated in the leading business categories above',
          'Open alerts highlight measurable deviations from historical rolling baselines',
        ],
    recommendedActions: isFr
      ? [
          'Passer en revue les alertes prioritaires et consigner une note d’équipe',
          'Télécharger le rapport exécutif complet depuis l’onglet Rapports pour le partage direction',
        ]
      : [
          'Review priority open alerts and record team investigation findings',
          'Download the executive summary from Reports for leadership distribution',
        ],
    suggestedLinks: [
      { label: isFr ? 'Télécharger un rapport' : 'Download Reports', href: '/reports' },
      { label: isFr ? 'Voir les alertes' : 'Review Open Alerts', href: '/alerts' },
      { label: isFr ? 'Voir la santé globale' : 'Inspect API Health', href: '/health' },
    ],
    confidenceLimitations: isFr
      ? 'Toutes les valeurs proviennent de requêtes déterministes vérifiées sur l’espace isolé de votre organisation.'
      : 'All figures are calculated deterministically from stored telemetry inside your isolated workspace.',
  };
}

export async function runAiAssistantQuery(params: {
  question: string;
  locale: 'en' | 'fr';
  context: AiWorkspaceContext;
}): Promise<StructuredAiResponse> {
  const safeQuestion = sanitizeUntrustedText(params.question);
  const deterministic = buildDeterministicResponse(safeQuestion, params.locale, params.context);

  const provider = (process.env.AI_PROVIDER || 'deterministic').toLowerCase();
  const configuredModel = process.env.AI_MODEL?.trim();

  if (provider === 'gemini' && process.env.GEMINI_API_KEY && configuredModel) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(configuredModel)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
      const systemPrompt =
        params.locale === 'fr'
          ? 'Tu es un analyste API Intelligence Hub. Réponds uniquement en français clair à partir des faits JSON vérifiés ci-dessous. N’invente aucun chiffre. Retourne un JSON avec les champs summary, impact, possibleExplanations (array), recommendedActions (array), confidenceLimitations.'
          : 'You are an API Intelligence Hub analyst. Respond strictly in clear English using ONLY the verified JSON facts below. Never invent statistics. Return JSON with fields: summary, impact, possibleExplanations (array), recommendedActions (array), confidenceLimitations.';

      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `${systemPrompt}\n\nVerified Workspace Facts:\n${JSON.stringify({
                    organization: params.context.organizationName,
                    kpis: params.context.analytics.kpis,
                    evidence: deterministic.evidence,
                  })}\n\nUser Question: ${safeQuestion}`,
                },
              ],
            },
          ],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
        signal: AbortSignal.timeout(10_000),
      });

      if (resp.ok) {
        const json = await resp.json();
        const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const parsed = JSON.parse(rawText);
          return {
            provider: 'gemini',
            modelName: configuredModel,
            locale: params.locale,
            summary: typeof parsed.summary === 'string' ? parsed.summary : deterministic.summary,
            evidence: deterministic.evidence,
            impact: typeof parsed.impact === 'string' ? parsed.impact : deterministic.impact,
            possibleExplanations: Array.isArray(parsed.possibleExplanations)
              ? parsed.possibleExplanations.map(String)
              : deterministic.possibleExplanations,
            recommendedActions: Array.isArray(parsed.recommendedActions)
              ? parsed.recommendedActions.map(String)
              : deterministic.recommendedActions,
            suggestedLinks: deterministic.suggestedLinks,
            confidenceLimitations:
              typeof parsed.confidenceLimitations === 'string'
                ? parsed.confidenceLimitations
                : deterministic.confidenceLimitations,
          };
        }
      }
    } catch {
      // Safe deterministic fallback
    }
  }

  return deterministic;
}
