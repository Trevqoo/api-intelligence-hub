'use client';

import React, { useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { ChevronDown, SlidersHorizontal, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

// Deterministic historical preview distribution (requests per minute observed across 28 demo sellers)
const SAMPLE_RPM_BUCKETS = [42, 58, 65, 74, 88, 96, 118, 134, 152, 168, 195, 214, 146, 108, 92, 81];

export function InteractivePolicyPreview() {
  const t = useTranslations('marketing.policyPreview');
  const locale = useLocale();
  const [rpmLimit, setRpmLimit] = useState(120);

  const totalSampled = SAMPLE_RPM_BUCKETS.reduce((sum, v) => sum + v, 0);
  const exceeded = SAMPLE_RPM_BUCKETS.reduce((sum, v) => sum + Math.max(0, v - rpmLimit), 0);
  const disruptionVal = (exceeded / totalSampled) * 100;
  const disruptionLabel =
    locale === 'fr'
      ? `${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(disruptionVal)}\u00A0%`
      : `${disruptionVal.toFixed(1)}%`;
  const affectedConsumers = rpmLimit < 90 ? 6 : rpmLimit < 140 ? 3 : rpmLimit < 190 ? 2 : 1;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#1D315C] dark:bg-[#0B1733]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#155DFC] dark:text-[#16D5F3]">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {t('prompt')}
        </span>
        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]">
          {rpmLimit} RPM
        </span>
      </div>

      <p className="mt-2 text-sm font-medium text-[#081A44] dark:text-[#F8FAFF]">
        {locale === 'fr'
          ? `Si une limite de ${rpmLimit} requêtes/minute avait été appliquée à /v2/availability, combien de requêtes observées auraient dépassé le seuil ?`
          : `If a maximum of ${rpmLimit} requests/minute were applied to /v2/availability, how many observed requests would have exceeded the limit?`}
      </p>

      <div className="mt-4">
        <input
          type="range"
          min={60}
          max={220}
          step={10}
          value={rpmLimit}
          onChange={(e) => setRpmLimit(Number(e.target.value))}
          aria-label="Simulated RPM Limit"
          className="w-full accent-[#155DFC] cursor-pointer"
        />
        <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400">
          <span>60 RPM</span>
          <span>120 RPM</span>
          <span>180 RPM</span>
          <span>220 RPM</span>
        </div>
      </div>

      {/* Visual minute-bucket bar strip */}
      <div className="mt-4 flex h-20 items-end gap-1.5 rounded-xl bg-slate-50 p-3 dark:bg-[#08142E]">
        {SAMPLE_RPM_BUCKETS.map((val, i) => {
          const pct = Math.min(100, Math.round((val / 220) * 100));
          const over = val > rpmLimit;
          return (
            <div key={i} className="flex h-full flex-1 flex-col justify-end">
              <div
                className={cn(
                  'w-full rounded-t-sm transition-all duration-200',
                  over ? 'bg-amber-500 dark:bg-amber-400' : 'bg-[#155DFC] dark:bg-[#087CFF]'
                )}
                style={{ height: `${pct}%` }}
                title={`${val} req/min`}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-[#1D315C] dark:bg-[#08142E]">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('statExceeded')}</p>
          <p className="mt-1 text-lg font-bold text-[#081A44] dark:text-white">
            {exceeded.toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-US')}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-[#1D315C] dark:bg-[#08142E]">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('statConsumers')}</p>
          <p className="mt-1 text-lg font-bold text-[#081A44] dark:text-white">{affectedConsumers}</p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-[#1D315C] dark:bg-[#08142E]">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('statDisruption')}</p>
          <p className="mt-1 text-lg font-bold text-amber-600 dark:text-amber-400">{disruptionLabel}</p>
        </div>
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-xl bg-blue-50/70 p-3 text-xs text-slate-700 dark:bg-[#102044] dark:text-slate-300">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#155DFC] dark:text-[#16D5F3]" />
        {t('safetyNote')}
      </p>
    </div>
  );
}

export function FaqAccordion({ items }: { items: Array<{ q: string; a: string }> }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-[#1D315C] dark:border-[#1D315C] dark:bg-[#0B1733]">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={idx} className="p-5">
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
            >
              <span className="text-sm font-semibold text-[#081A44] dark:text-[#F8FAFF]">{item.q}</span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200',
                  isOpen && 'rotate-180 text-[#155DFC] dark:text-[#16D5F3]'
                )}
              />
            </button>
            {isOpen ? (
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.a}</p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
