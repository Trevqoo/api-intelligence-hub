'use client';

import React, { useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Users, Activity, Cpu, ShieldCheck, ArrowRight, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type StageKey = 'consumers' | 'events' | 'engine' | 'actions';

const STAGES: Array<{
  key: StageKey;
  icon: React.ComponentType<{ className?: string }>;
  metricEn: string;
  metricFr: string;
  sampleEn: string;
  sampleFr: string;
}> = [
  {
    key: 'consumers',
    icon: Users,
    metricEn: '28 Sellers · 14 API Consumers',
    metricFr: '28 Vendeurs · 14 Consommateurs API',
    sampleEn: `consumer: "EuroPass OTA Aggregator" (multi-seller)\nseller:   "SLR-004 · Riviera Boat Charters"\nscopes:   ["availability:read", "reservations:write"]`,
    sampleFr: `consommateur : "EuroPass OTA" (multi-vendeurs)\nvendeur      : "SLR-004 · Riviera Boat Charters"\npermissions  : ["disponibilités:lecture", "réservations:écriture"]`,
  },
  {
    key: 'events',
    icon: Activity,
    metricEn: 'Secret-Redacted · Deduplicated',
    metricFr: 'Secrets masqués · Dédupliqué',
    sampleEn: `GET /v2/sellers/:id/availability?date=2026-11-24\nstatus: 200 OK · duration: 142 ms · size: 18.4 KB\nauth_header: "[REDACTED]" · deduplicated: yes`,
    sampleFr: `GET /v2/sellers/:id/availability?date=2026-11-24\nstatut : 200 OK · durée : 142 ms · taille : 18,4 Ko\nclé_api : "[MASQUÉ]" · dédupliqué : oui`,
  },
  {
    key: 'engine',
    icon: Cpu,
    metricEn: '14 Categories · Rolling Baselines',
    metricFr: '14 Catégories · Références glissantes',
    sampleEn: `category:   "Availability" (deterministic rule #04)\nbaseline7d: 2,150 req/day · observed: 6,140 (+185%)\ndetection:  Traffic Volume Spike (High severity)`,
    sampleFr: `catégorie   : "Disponibilités" (règle déterministe n°04)\nmoyenne_7j  : 2 150 req/j · observé : 6 140 (+185 %)\ndétection   : Pic inhabituel de trafic (Sévérité élevée)`,
  },
  {
    key: 'actions',
    icon: ShieldCheck,
    metricEn: '5-Part Alert · Policy Simulator',
    metricFr: 'Alerte en 5 points · Simulateur',
    sampleEn: `alert:      "Unusual Availability API Activity"\nsimulation: "120 RPM policy -> 412 exceeded (3.1% impact)"\nnext_step:  "Confirm polling cadence with partner owner"`,
    sampleFr: `alerte     : "Activité API inhabituelle (Disponibilités)"\nsimulation : "Plafond 120 RPM → 412 dépassées (3,1 % d’impact)"\naction     : "Vérifier la fréquence de synchro avec le partenaire"`,
  },
];

export function HeroPipelineDiagram() {
  const t = useTranslations('marketing.flow');
  const locale = useLocale();
  const isFr = locale === 'fr';
  const [active, setActive] = useState<StageKey>('engine');
  const current = STAGES.find((s) => s.key === active) || STAGES[0];

  return (
    <div className="rounded-3xl border border-slate-200/90 bg-white/95 p-4 shadow-xl shadow-blue-950/5 backdrop-blur-sm dark:border-[#1D315C] dark:bg-[#0B1733]/95 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-[#1D315C]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#155DFC] dark:text-[#16D5F3]">
            {t('title')}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('subtitle')}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {isFr ? 'Pipeline déterministe' : 'Deterministic Pipeline'}
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const isSelected = stage.key === active;
          return (
            <div key={stage.key} className="relative flex items-stretch">
              <button
                type="button"
                onClick={() => setActive(stage.key)}
                className={cn(
                  'group flex w-full flex-col rounded-2xl border p-3.5 text-left transition-all cursor-pointer',
                  isSelected
                    ? 'border-[#155DFC] bg-blue-50/70 shadow-sm dark:border-[#16D5F3] dark:bg-[#102044]'
                    : 'border-slate-200 bg-slate-50/50 hover:border-blue-300 hover:bg-white dark:border-[#1D315C] dark:bg-[#08142E] dark:hover:border-blue-700'
                )}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-xl transition-colors',
                      isSelected
                        ? 'bg-[#155DFC] text-white dark:bg-[#16D5F3] dark:text-[#081A44]'
                        : 'bg-white text-[#155DFC] border border-slate-200 dark:bg-[#0B1733] dark:border-[#1D315C] dark:text-[#16D5F3]'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-slate-400">0{idx + 1}</span>
                </div>
                <p className="mt-2.5 text-sm font-semibold text-[#081A44] dark:text-[#F8FAFF]">
                  {t(`stages.${stage.key}.title`)}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {t(`stages.${stage.key}.caption`)}
                </p>
                <p className="mt-2 text-[11px] font-medium text-[#155DFC] dark:text-[#16D5F3]">
                  {isFr ? stage.metricFr : stage.metricEn}
                </p>
              </button>
              {idx < STAGES.length - 1 ? (
                <ArrowRight className="animate-pulse-flow hidden lg:block absolute -right-2.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-[#087CFF]" />
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 rounded-2xl border border-slate-200/80 bg-[#081A44] p-4 text-white dark:border-[#1D315C] lg:grid-cols-12">
        <div className="lg:col-span-5 flex flex-col justify-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16D5F3]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {t(`stages.${current.key}.title`)}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
            {t(`stages.${current.key}.detail`)}
          </p>
        </div>
        <div className="lg:col-span-7">
          <pre className="overflow-x-auto rounded-xl border border-white/10 bg-[#05102B] p-3 font-mono text-xs leading-relaxed text-cyan-200">
            {isFr ? current.sampleFr : current.sampleEn}
          </pre>
        </div>
      </div>
    </div>
  );
}
