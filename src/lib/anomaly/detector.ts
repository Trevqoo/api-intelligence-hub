import type { EventMetricRow } from '@/lib/analytics/engine';
import { localizeOperationCategory } from '@/lib/i18n-helpers';

export interface DetectedAnomalyCandidate {
  ruleCode: string;
  category: string;
  severity: 'informational' | 'low' | 'medium' | 'high' | 'critical';
  sellerId: string | null;
  sellerName: string;
  apiConsumerId: string | null;
  consumerName: string;
  baselineValue: number;
  observedValue: number;
  relativeChangePct: number;
  thresholdValue: number;
  evidenceEventIds: string[];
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
  evidenceSummary: Record<string, unknown>;
}

export interface AnomalyDetectionConfig {
  volumeSpikeRatio?: number; // e.g. 2.2x over rolling baseline
  errorRateThresholdPct?: number; // e.g. 12%
  authErrorCountThreshold?: number; // e.g. 15 auth failures
  authErrorRateThresholdPct?: number; // e.g. 10%
  largeExportBytesThreshold?: number; // e.g. 1.5MB total
  latencyP95ThresholdMs?: number; // e.g. 900ms
}

export function detectAnomaliesFromEvents(
  events: EventMetricRow[],
  sellerQuotas: Record<string, number> = {},
  config: AnomalyDetectionConfig = {}
): DetectedAnomalyCandidate[] {
  const {
    volumeSpikeRatio = 2.1,
    errorRateThresholdPct = 12,
    authErrorCountThreshold = 10,
    authErrorRateThresholdPct = 10,
    largeExportBytesThreshold = 800_000,
    latencyP95ThresholdMs = 850,
  } = config;

  if (events.length === 0) return [];

  const results: DetectedAnomalyCandidate[] = [];
  const bySeller = new Map<string, EventMetricRow[]>();

  for (const ev of events) {
    const key = ev.sellerId || 'org_wide';
    const arr = bySeller.get(key) || [];
    arr.push(ev);
    bySeller.set(key, arr);
  }

  // Sort all timestamps to find recent 24h vs historical baseline
  const maxTime = Math.max(...events.map((e) => e.occurredAt.getTime()));
  const recentCutoff = maxTime - 24 * 60 * 60 * 1000;

  for (const [sellerKey, sellerEvents] of bySeller.entries()) {
    if (sellerEvents.length < 12) continue;
    const sellerId = sellerKey === 'org_wide' ? null : sellerKey;
    const sellerName = sellerEvents.find((e) => e.sellerName)?.sellerName || sellerKey;
    const primaryConsumer = sellerEvents.find((e) => e.apiConsumerId);
    const consumerId = primaryConsumer?.apiConsumerId || null;
    const consumerName = primaryConsumer?.consumerName || consumerId || 'API Consumer';

    // 1. Auth Failure Burst Detection (401/403)
    const authFailures = sellerEvents.filter((e) => e.httpStatus === 401 || e.httpStatus === 403);
    const authRate = (authFailures.length / sellerEvents.length) * 100;
    if (authFailures.length >= authErrorCountThreshold && authRate >= authErrorRateThresholdPct) {
      const topEp = authFailures[0]?.endpointTemplate || '/v2/auth';
      results.push({
        ruleCode: 'AUTH_FAILURE_BURST',
        category: 'authentication',
        severity: authRate >= 30 || authFailures.length >= 40 ? 'critical' : 'high',
        sellerId,
        sellerName,
        apiConsumerId: consumerId,
        consumerName,
        baselineValue: 1.5,
        observedValue: Number(authRate.toFixed(1)),
        relativeChangePct: Number((((authRate - 1.5) / 1.5) * 100).toFixed(1)),
        thresholdValue: authErrorRateThresholdPct,
        evidenceEventIds: authFailures.slice(0, 12).map((e) => e.id),
        titleEn: `Repeated Authentication Failures — ${sellerName}`,
        titleFr: `Échecs répétés d'authentification — ${sellerName}`,
        summaryEn: `${authFailures.length} HTTP 401/403 responses (${authRate.toFixed(1)}% of traffic) were recorded for ${sellerName}, primarily on ${topEp}.`,
        summaryFr: `${authFailures.length} réponses HTTP 401/403 (${authRate.toFixed(1)} % du trafic) ont été enregistrées pour ${sellerName}, principalement sur ${topEp}.`,
        detectionReasonEn: `Authentication failure rate reached ${authRate.toFixed(1)}%, exceeding the configured ${authErrorRateThresholdPct}% threshold and ${authErrorCountThreshold}-event minimum.`,
        detectionReasonFr: `Le taux d'échecs d'authentification a atteint ${authRate.toFixed(1)} %, dépassant le seuil configuré de ${authErrorRateThresholdPct} % et le minimum de ${authErrorCountThreshold} événements.`,
        explanationsEn: [
          'Recent API key rotation where one partner worker still sends an expired credential',
          'Misconfigured OAuth scope mapping on an integration deployment',
          'Unauthorized credential probing or replay attempt',
        ],
        explanationsFr: [
          'Rotation récente de clé API avec un service partenaire utilisant encore l\'ancien identifiant',
          'Erreur de configuration des permissions OAuth lors d\'un déploiement',
          'Tentative non autorisée d\'utilisation ou de test d\'identifiants',
        ],
        recommendationsEn: [
          'Verify credential rotation timestamps and scope grants for the associated API consumer',
          'Contact the partner technical owner to confirm token refresh configuration',
          'Monitor whether failures continue after credential validation',
        ],
        recommendationsFr: [
          'Vérifier la date de dernière rotation et les scopes accordés au consommateur API associé',
          'Contacter le responsable technique du partenaire pour confirmer le renouvellement du jeton',
          'Vérifier la disparition des codes 401/403 après correction',
        ],
        evidenceSummary: {
          authFailureCount: authFailures.length,
          totalRequests: sellerEvents.length,
          authFailureRatePct: Number(authRate.toFixed(2)),
          topEndpoint: topEp,
        },
      });
    }

    // 2. Volume Spike vs Rolling Baseline (with batch-sync sensitivity)
    const recentEvents = sellerEvents.filter((e) => e.occurredAt.getTime() >= recentCutoff);
    const priorEvents = sellerEvents.filter((e) => e.occurredAt.getTime() < recentCutoff);
    if (recentEvents.length >= 25 && priorEvents.length >= 15) {
      const priorSpanDays = Math.max(
        1,
        (recentCutoff - Math.min(...priorEvents.map((e) => e.occurredAt.getTime()))) / (24 * 60 * 60 * 1000)
      );
      const dailyBaseline = priorEvents.length / priorSpanDays;
      const ratio = recentEvents.length / Math.max(1, dailyBaseline);

      if (ratio >= volumeSpikeRatio) {
        const pctChange = Math.round((ratio - 1) * 100);
        const catCounts = new Map<string, number>();
        for (const e of recentEvents) {
          catCounts.set(e.operationCategory, (catCounts.get(e.operationCategory) || 0) + 1);
        }
        const topCat = Array.from(catCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || 'availability';
        const catEn = localizeOperationCategory(topCat, 'en');
        const catFr = localizeOperationCategory(topCat, 'fr');
        results.push({
          ruleCode: 'VOLUME_SPIKE_BASELINE',
          category: topCat,
          severity: ratio >= 3.2 ? 'high' : 'medium',
          sellerId,
          sellerName,
          apiConsumerId: consumerId,
          consumerName,
          baselineValue: Math.round(dailyBaseline),
          observedValue: recentEvents.length,
          relativeChangePct: pctChange,
          thresholdValue: Math.round(dailyBaseline * volumeSpikeRatio),
          evidenceEventIds: recentEvents.slice(0, 12).map((e) => e.id),
          titleEn: `Unusual ${catEn} API Activity — ${sellerName}`,
          titleFr: `Activité API inhabituelle (${catFr}) — ${sellerName}`,
          summaryEn: `${sellerName} increased ${catEn.toLowerCase()} API requests by ${pctChange}% (${recentEvents.length} observed in 24h vs. ${Math.round(dailyBaseline)} rolling daily baseline).`,
          summaryFr: `${sellerName} a augmenté ses requêtes API de ${catFr.toLowerCase()} de ${pctChange}\u00A0% (${recentEvents.length} observées sur 24\u00A0h contre une moyenne glissante de ${Math.round(dailyBaseline)}/jour).`,
          detectionReasonEn: `Observed 24-hour volume (${recentEvents.length}) reached ${ratio.toFixed(2)}x the seller's rolling historical average (${Math.round(dailyBaseline)}/day), exceeding the ${volumeSpikeRatio}x threshold.`,
          detectionReasonFr: `Le volume observé sur 24 h (${recentEvents.length}) a atteint ${ratio.toFixed(2)}x la moyenne historique glissante du vendeur (${Math.round(dailyBaseline)}/jour), dépassant le seuil de ${volumeSpikeRatio}x.`,
          explanationsEn: [
            'New channel integration or scheduled catalog synchronization',
            'Seasonal operational demand increase or promotional campaign',
            'Misconfigured polling interval or automated data collection loop',
          ],
          explanationsFr: [
            'Nouvelle intégration partenaire ou synchronisation planifiée du catalogue',
            'Hausse saisonnière de la demande ou campagne promotionnelle',
            'Intervalle de sondage mal réglé ou collecte automatisée répétitive',
          ],
          recommendationsEn: [
            'Review the integration polling cadence and confirm whether the increased traffic is expected',
            'Check whether pagination cursors or caching headers are properly honored',
            'Run a historical quota simulation before proposing any rate-limit adjustment',
          ],
          recommendationsFr: [
            'Vérifier la cadence de sondage de l\'intégration et confirmer si ce trafic est attendu',
            'Contrôler la gestion des curseurs de pagination et de la mise en cache',
            'Exécuter une simulation historique de quota avant toute proposition d\'ajustement',
          ],
          evidenceSummary: {
            observed24h: recentEvents.length,
            baselineDaily: Math.round(dailyBaseline),
            multiplier: Number(ratio.toFixed(2)),
            primaryCategory: topCat,
          },
        });
      }
    }

    // 3. Elevated Server / Integration Error Rate (5xx or 429)
    const serverErrors = sellerEvents.filter((e) => e.httpStatus >= 500);
    const serverErrPct = (serverErrors.length / sellerEvents.length) * 100;
    if (serverErrors.length >= 6 && serverErrPct >= errorRateThresholdPct) {
      results.push({
        ruleCode: 'HIGH_SERVER_ERROR_RATE',
        category: 'webhooks',
        severity: serverErrPct >= 25 ? 'critical' : 'high',
        sellerId,
        sellerName,
        apiConsumerId: consumerId,
        consumerName,
        baselineValue: 1.0,
        observedValue: Number(serverErrPct.toFixed(1)),
        relativeChangePct: Number((((serverErrPct - 1) / 1) * 100).toFixed(1)),
        thresholdValue: errorRateThresholdPct,
        evidenceEventIds: serverErrors.slice(0, 12).map((e) => e.id),
        titleEn: `Elevated 5xx Integration Error Rate — ${sellerName}`,
        titleFr: `Taux d'erreurs 5xx élevé — ${sellerName}`,
        summaryEn: `${serverErrors.length} server-side errors (${serverErrPct.toFixed(1)}%) impacted API calls associated with ${sellerName}.`,
        summaryFr: `${serverErrors.length} erreurs serveur (${serverErrPct.toFixed(1)} %) ont affecté les appels API associés à ${sellerName}.`,
        detectionReasonEn: `5xx response ratio reached ${serverErrPct.toFixed(1)}%, above the ${errorRateThresholdPct}% operational health threshold.`,
        detectionReasonFr: `La proportion de réponses 5xx a atteint ${serverErrPct.toFixed(1)} %, au-delà du seuil de santé de ${errorRateThresholdPct} %.`,
        explanationsEn: [
          'Downstream upstream timeout or service saturation during peak requests',
          'Malformed payload edge case triggering unhandled server exceptions',
          'Webhook receiver endpoint unavailability',
        ],
        explanationsFr: [
          'Saturation ou délai d\'attente d\'un service en aval lors des pics de charge',
          'Cas particulier de requête déclenchant une erreur applicative non gérée',
          'Indisponibilité temporaire du récepteur webhook partenaire',
        ],
        recommendationsEn: [
          'Inspect failing endpoint templates and correlation IDs in the Event Explorer',
          'Check response latency spikes correlated with the 5xx window',
          'Notify technical support if upstream retries are amplifying load',
        ],
        recommendationsFr: [
          'Inspecter les endpoints en échec et les identifiants de corrélation dans l\'Explorateur',
          'Vérifier la corrélation entre la hausse de latence et la fenêtre 5xx',
          'Alerter le support technique si les tentatives de réessai amplifient la charge',
        ],
        evidenceSummary: {
          serverErrorCount: serverErrors.length,
          totalRequests: sellerEvents.length,
          serverErrorRatePct: Number(serverErrPct.toFixed(2)),
        },
      });
    }

    // 4. Large Data Export / Repeated Pagination Sweep
    const totalBytes = sellerEvents.reduce((acc, e) => acc + e.responseSizeBytes, 0);
    const exportEvents = sellerEvents.filter(
      (e) => e.operationCategory === 'data_export' || e.responseSizeBytes >= 45_000
    );
    if (totalBytes >= largeExportBytesThreshold && exportEvents.length >= 12) {
      results.push({
        ruleCode: 'LARGE_DATA_EXPORT_VOLUME',
        category: 'data_export',
        severity: 'medium',
        sellerId,
        sellerName,
        apiConsumerId: consumerId,
        consumerName,
        baselineValue: Math.round(largeExportBytesThreshold / 1024),
        observedValue: Math.round(totalBytes / 1024),
        relativeChangePct: Math.round(((totalBytes - largeExportBytesThreshold) / largeExportBytesThreshold) * 100),
        thresholdValue: Math.round(largeExportBytesThreshold / 1024),
        evidenceEventIds: exportEvents.slice(0, 12).map((e) => e.id),
        titleEn: `High Response Payload & Bulk Pagination — ${sellerName}`,
        titleFr: `Volume de réponse élevé et pagination massive — ${sellerName}`,
        summaryEn: `${exportEvents.length} large-payload or export responses totaling ${(totalBytes / 1024 / 1024).toFixed(2)} MB were observed for ${sellerName}.`,
        summaryFr: `${exportEvents.length} réponses volumineuses ou d'export totalisant ${(totalBytes / 1024 / 1024).toFixed(2)} Mo ont été observées pour ${sellerName}.`,
        detectionReasonEn: `Cumulative response payload (${Math.round(totalBytes / 1024)} KB) exceeded the ${Math.round(largeExportBytesThreshold / 1024)} KB review threshold across ${exportEvents.length} large responses.`,
        detectionReasonFr: `Le volume cumulé des réponses (${Math.round(totalBytes / 1024)} Ko) a dépassé le seuil de revue de ${Math.round(largeExportBytesThreshold / 1024)} Ko sur ${exportEvents.length} réponses volumineuses.`,
        explanationsEn: [
          'Scheduled full-catalog synchronization or reporting export',
          'Missing incremental sync filter (e.g. updated_since parameter)',
          'Automated bulk data collection across paginated endpoints',
        ],
        explanationsFr: [
          'Synchronisation complète planifiée du catalogue ou export de reporting',
          'Absence de filtre incrémental (ex. paramètre updated_since)',
          'Collecte automatisée répétée sur des endpoints paginés',
        ],
        recommendationsEn: [
          'Confirm with the partner whether a full backfill sync was scheduled',
          'Recommend incremental delta queries or smaller page sizes',
          'Simulate an export restriction policy before applying tighter limits',
        ],
        recommendationsFr: [
          'Confirmer auprès du partenaire si une resynchronisation complète était planifiée',
          'Recommander l\'usage de requêtes différentielles ou de pages plus petites',
          'Simuler une règle de restriction d\'export avant d\'ajuster les limites',
        ],
        evidenceSummary: {
          largeResponses: exportEvents.length,
          totalKilobytes: Math.round(totalBytes / 1024),
        },
      });
    }

    // 5. Quota Approaching / Exhaustion
    const dailyQuota = sellerId ? sellerQuotas[sellerId] : undefined;
    if (dailyQuota && dailyQuota > 0 && recentEvents.length >= dailyQuota * 0.85) {
      const pct = Math.round((recentEvents.length / dailyQuota) * 100);
      results.push({
        ruleCode: 'QUOTA_EXHAUSTION_RISK',
        category: 'configuration',
        severity: pct >= 100 ? 'high' : 'medium',
        sellerId,
        sellerName,
        apiConsumerId: consumerId,
        consumerName,
        baselineValue: dailyQuota,
        observedValue: recentEvents.length,
        relativeChangePct: pct - 100,
        thresholdValue: Math.round(dailyQuota * 0.85),
        evidenceEventIds: recentEvents.slice(0, 10).map((e) => e.id),
        titleEn: `Daily Quota Utilization at ${pct}% — ${sellerName}`,
        titleFr: `Utilisation du quota quotidien à ${pct} % — ${sellerName}`,
        summaryEn: `${sellerName} consumed ${recentEvents.length} of ${dailyQuota} daily quota units (${pct}%).`,
        summaryFr: `${sellerName} a consommé ${recentEvents.length} sur ${dailyQuota} requêtes du quota quotidien (${pct} %).`,
        detectionReasonEn: `24-hour request count reached ${pct}% of the seller's configured daily quota (${dailyQuota}).`,
        detectionReasonFr: `Le volume sur 24 h a atteint ${pct} % du quota quotidien configuré pour ce vendeur (${dailyQuota}).`,
        explanationsEn: [
          'Legitimate business growth or peak season reservation volume',
          'Multiple connected integrations sharing one seller quota',
        ],
        explanationsFr: [
          'Croissance légitime d\'activité ou pic saisonnier de réservations',
          'Plusieurs intégrations connectées partageant le même quota vendeur',
        ],
        recommendationsEn: [
          'Coordinate with Customer Success to evaluate a quota tier adjustment',
          'Review duplicate polling across connected integrations',
        ],
        recommendationsFr: [
          'Coordonner avec l\'équipe Succès Client pour évaluer une révision du quota',
          'Vérifier l\'absence de doublons de sondage entre intégrations',
        ],
        evidenceSummary: {
          observed24h: recentEvents.length,
          dailyQuota,
          utilizationPct: pct,
        },
      });
    }

    // 6. Latency Degradation
    const sortedDur = sellerEvents.map((e) => e.responseDurationMs).sort((a, b) => a - b);
    const p95 = sortedDur[Math.min(sortedDur.length - 1, Math.ceil(sortedDur.length * 0.95) - 1)] || 0;
    if (p95 >= latencyP95ThresholdMs) {
      results.push({
        ruleCode: 'LATENCY_DEGRADATION',
        category: 'availability',
        severity: p95 >= 1400 ? 'high' : 'low',
        sellerId,
        sellerName,
        apiConsumerId: consumerId,
        consumerName,
        baselineValue: 220,
        observedValue: p95,
        relativeChangePct: Math.round(((p95 - 220) / 220) * 100),
        thresholdValue: latencyP95ThresholdMs,
        evidenceEventIds: sellerEvents
          .filter((e) => e.responseDurationMs >= latencyP95ThresholdMs)
          .slice(0, 10)
          .map((e) => e.id),
        titleEn: `Elevated P95 Response Latency (${p95} ms) — ${sellerName}`,
        titleFr: `Latence P95 élevée (${p95} ms) — ${sellerName}`,
        summaryEn: `P95 API latency for ${sellerName} reached ${p95} ms against a typical 220 ms baseline.`,
        summaryFr: `La latence API P95 pour ${sellerName} a atteint ${p95} ms contre une base habituelle de 220 ms.`,
        detectionReasonEn: `Observed P95 latency (${p95} ms) exceeded the ${latencyP95ThresholdMs} ms threshold.`,
        detectionReasonFr: `La latence P95 observée (${p95} ms) a dépassé le seuil configuré de ${latencyP95ThresholdMs} ms.`,
        explanationsEn: [
          'Heavy unindexed query filters or wide date-range availability searches',
          'Temporary upstream database contention',
        ],
        explanationsFr: [
          'Filtres de recherche lourds ou plages de dates de disponibilité très larges',
          'Contention temporaire sur la base de données en amont',
        ],
        recommendationsEn: [
          'Inspect slow endpoints in the API Health Center',
          'Encourage bounded date-range windows on partner availability queries',
        ],
        recommendationsFr: [
          'Examiner les endpoints lents dans le Centre de santé API',
          'Recommander des plages de dates bornées pour les requêtes de disponibilité',
        ],
        evidenceSummary: {
          p95LatencyMs: p95,
          thresholdMs: latencyP95ThresholdMs,
        },
      });
    }
  }

  return results;
}
