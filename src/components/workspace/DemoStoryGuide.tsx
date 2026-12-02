'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { Compass, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import type { DemoScenarioId } from '@/lib/demo/engine';
import { localizeScenario } from '@/lib/i18n-helpers';

interface StoryStep {
  titleEn: string;
  titleFr: string;
  descEn: string;
  descFr: string;
  href: string;
}

const SCENARIO_STORIES: Record<DemoScenarioId, StoryStep[]> = {
  seller_investigation: [
    {
      titleEn: 'Inspect Riviera Boat Charters',
      titleFr: 'Examiner Riviera Boat Charters',
      descEn: 'See why availability calls jumped sharply above the 7-day baseline.',
      descFr: 'Observez pourquoi les appels de disponibilités dépassent l’habitude.',
      href: '/demo/sellers/ds_04',
    },
    {
      titleEn: 'Review the 5-part Alert',
      titleFr: 'Lire l’alerte expliquée en 5 points',
      descEn: 'Read the plain-language explanation, visual proof, and next actions.',
      descFr: 'Découvrez la cause, les preuves visuelles et les actions recommandées.',
      href: '/demo/alerts',
    },
    {
      titleEn: 'Test a Safe Rate Limit',
      titleFr: 'Tester une limite sans risque',
      descEn: 'Preview what a 60 req/min guard would do on real historical logs.',
      descFr: 'Simulez l’effet d’un plafond avant de toucher la production.',
      href: '/demo/policies',
    },
  ],
  auth_problems: [
    {
      titleEn: 'Identify Rejected Credentials',
      titleFr: 'Repérer les clés refusées (401/403)',
      descEn: 'Check which partner integration is sending expired or invalid tokens.',
      descFr: 'Identifiez quel partenaire envoie des identifiants expirés ou invalides.',
      href: '/demo/alerts',
    },
    {
      titleEn: 'Inspect Failed Events',
      titleFr: 'Filtrer les appels en erreur',
      descEn: 'Verify automatic secret redaction on real request traces.',
      descFr: 'Vérifiez le masquage automatique des secrets dans les journaux.',
      href: '/demo/events',
    },
    {
      titleEn: 'Ask the AI Copilot',
      titleFr: 'Interroger l’Assistant IA',
      descEn: 'Get a concise security summary ready to share with the partner.',
      descFr: 'Obtenez une synthèse claire prête à partager au partenaire.',
      href: '/demo/ai',
    },
  ],
  high_traffic: [
    {
      titleEn: 'Compare Top Sellers',
      titleFr: 'Comparer les vendeurs les plus actifs',
      descEn: 'Spot which partners are approaching their daily quota limit.',
      descFr: 'Repérez quels partenaires approchent de leur quota quotidien.',
      href: '/demo/sellers',
    },
    {
      titleEn: 'Check Platform Speed',
      titleFr: 'Vérifier la rapidité de la plateforme',
      descEn: 'Confirm whether high demand is slowing down response times.',
      descFr: 'Vérifiez si le pic de trafic ralentit les temps de réponse.',
      href: '/demo/health',
    },
    {
      titleEn: 'Run a Quota Simulation',
      titleFr: 'Simuler un ajustement de quota',
      descEn: 'Measure impact across all sellers before changing any rule.',
      descFr: 'Mesurez l’impact sur chaque vendeur avant toute modification.',
      href: '/demo/policies',
    },
  ],
  bulk_data_sync: [
    {
      titleEn: 'Review Export Alerts',
      titleFr: 'Examiner l’alerte d’export massif',
      descEn: 'See which consumer is downloading large catalog or booking exports.',
      descFr: 'Voyez quel consommateur télécharge de gros volumes de données.',
      href: '/demo/alerts',
    },
    {
      titleEn: 'Explore Usage Patterns',
      titleFr: 'Analyser la répartition des usages',
      descEn: 'Compare export traffic against regular reservation activity.',
      descFr: 'Comparez les exports par rapport aux réservations normales.',
      href: '/demo/analytics',
    },
    {
      titleEn: 'Draft an Export Guard',
      titleFr: 'Préparer une règle d’encadrement',
      descEn: 'Test a safe pagination or export ceiling in simulation mode.',
      descFr: 'Testez un plafond d’export en mode simulation sécurisé.',
      href: '/demo/policies',
    },
  ],
  rate_limit_simulation: [
    {
      titleEn: 'Open Policy Simulator',
      titleFr: 'Ouvrir le simulateur de politiques',
      descEn: 'Slide the request threshold to preview affected sellers immediately.',
      descFr: 'Faites glisser le seuil pour voir instantanément les vendeurs impactés.',
      href: '/demo/policies',
    },
    {
      titleEn: 'Review Top Traffic Sellers',
      titleFr: 'Vérifier les vendeurs concernés',
      descEn: 'Open any seller profile to check quota headroom and notes.',
      descFr: 'Ouvrez la fiche d’un vendeur pour vérifier sa marge de quota.',
      href: '/demo/sellers',
    },
    {
      titleEn: 'Generate Executive Brief',
      titleFr: 'Générer un résumé direction',
      descEn: 'Export a clear report explaining the recommended threshold.',
      descFr: 'Exportez un rapport clair expliquant le seuil recommandé.',
      href: '/demo/reports',
    },
  ],
  integration_health_issue: [
    {
      titleEn: 'Open Health Center',
      titleFr: 'Ouvrir le centre de santé',
      descEn: 'Locate degraded integrations with high error rates or slow P95.',
      descFr: 'Repérez les intégrations dégradées ou ralenties en un coup d’œil.',
      href: '/demo/health',
    },
    {
      titleEn: 'Inspect Active Incident',
      titleFr: 'Investiguer l’incident actif',
      descEn: 'Track root cause, status, and team notes in one investigation view.',
      descFr: 'Suivez la cause, le statut et les notes d’équipe au même endroit.',
      href: '/demo/alerts',
    },
    {
      titleEn: 'Generate AI Triage Summary',
      titleFr: 'Obtenir un diagnostic IA',
      descEn: 'Summarize affected endpoints and sellers backed by verified telemetry.',
      descFr: 'Résumez les endpoints et vendeurs touchés sur preuves vérifiées.',
      href: '/demo/ai',
    },
  ],
  normal_operations: [
    {
      titleEn: 'Explore the 28 Sellers',
      titleFr: 'Parcourir les 28 vendeurs',
      descEn: 'See healthy traffic, quota bars, and business categories.',
      descFr: 'Découvrez les vendeurs sains, leurs quotas et secteurs d’activité.',
      href: '/demo/sellers',
    },
    {
      titleEn: 'Ask the AI Copilot',
      titleFr: 'Interroger l’Assistant IA',
      descEn: 'Ask any business question in plain English or French.',
      descFr: 'Posez une question métier en français simple et vérifiez les preuves.',
      href: '/demo/ai',
    },
    {
      titleEn: 'Switch Demo Scenarios',
      titleFr: 'Changer de scénario démo',
      descEn: 'Use the top bar dropdown to trigger an incident or traffic spike.',
      descFr: 'Utilisez le menu en haut pour simuler un incident ou un pic.',
      href: '/demo/health',
    },
  ],
};

export function DemoStoryGuide({ scenario }: { scenario: DemoScenarioId }) {
  const locale = useLocale();
  const isFr = locale === 'fr';
  const [collapsed, setCollapsed] = useState(false);
  const steps = SCENARIO_STORIES[scenario] || SCENARIO_STORIES.seller_investigation;

  return (
    <div className="rounded-2xl border border-blue-200/70 bg-white p-4 shadow-xs dark:border-[#1D315C] dark:bg-[#0B1733]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-[#155DFC] dark:bg-blue-950/60 dark:text-[#16D5F3]">
            <Compass className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#081A44] dark:text-white">
              {isFr ? 'Parcours guidé en 3 étapes' : '3-Step Interactive Walkthrough'}
              <span className="ml-2 font-normal text-slate-500 dark:text-slate-400">
                · {localizeScenario(scenario, locale)}
              </span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-[#081A44] dark:text-slate-400 dark:hover:bg-[#102044] dark:hover:text-white cursor-pointer"
        >
          {collapsed
            ? isFr
              ? 'Afficher le guide'
              : 'Show guide'
            : isFr
              ? 'Réduire'
              : 'Minimize'}
          {collapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
        </button>
      </div>

      {!collapsed ? (
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {steps.map((step, index) => (
            <Link
              key={index}
              href={step.href}
              className="group flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 transition-all hover:border-[#155DFC] hover:bg-blue-50/40 dark:border-[#1D315C] dark:bg-[#08142E] dark:hover:border-[#16D5F3]"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#155DFC] text-xs font-bold text-white">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center justify-between gap-1 text-xs font-semibold text-[#081A44] group-hover:text-[#155DFC] dark:text-white dark:group-hover:text-[#16D5F3]">
                  <span className="truncate">{isFr ? step.titleFr : step.titleEn}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" />
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                  {isFr ? step.descFr : step.descEn}
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
