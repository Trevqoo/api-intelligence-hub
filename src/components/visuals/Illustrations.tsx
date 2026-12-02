'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { cn } from '@/lib/utils';
import { localizeHealthStatus } from '@/lib/i18n-helpers';

/**
 * Reusable Animated SVG Radial Health Gauge (0–100) with Insufficient Data support
 */
export function HealthScoreRing({
  score,
  status,
  size = 128,
  showCaption = true,
  className,
}: {
  score: number | null;
  status: string;
  size?: number;
  showCaption?: boolean;
  className?: string;
}) {
  const locale = useLocale();
  const strokeWidth = Math.max(8, Math.round(size * 0.085));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = score === null ? 0 : Math.max(0, Math.min(100, score));
  const dashOffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    score === null
      ? '#94A3B8'
      : score >= 82
        ? '#10B981'
        : score >= 60
          ? '#F59E0B'
          : '#E11D48';

  const statusText = localizeHealthStatus(status, locale);

  return (
    <div className={cn('inline-flex flex-col items-center justify-center', className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-slate-200 dark:text-[#1D315C]"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className={cn(
              'font-bold tracking-tight text-[#081A44] dark:text-white',
              size >= 120 ? 'text-2xl' : 'text-lg'
            )}
          >
            {score !== null ? score : '—'}
          </span>
          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
            {score !== null ? '/ 100' : locale === 'fr' ? 'Insuff.' : 'N/A'}
          </span>
        </div>
      </div>
      {showCaption ? (
        <span
          className="mt-2 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
          style={{
            backgroundColor: `${strokeColor}1A`,
            color: strokeColor,
          }}
        >
          {statusText}
        </span>
      ) : null}
    </div>
  );
}

/**
 * Interactive Before / After Illustration: Chaotic Raw Logs -> Clear Business Intelligence
 */
export function LogToClarityIllustration() {
  const locale = useLocale();
  const isFr = locale === 'fr';
  const [view, setView] = useState<'after' | 'before'>('after');

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-[#1D315C] dark:bg-[#0B1733]">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#155DFC] dark:text-[#16D5F3]">
          {isFr ? 'Transformation instantanée' : 'Instant Translation'}
        </span>
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs dark:border-[#1D315C] dark:bg-[#08142E]">
          <button
            type="button"
            onClick={() => setView('before')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer',
              view === 'before'
                ? 'bg-[#081A44] text-white dark:bg-slate-700'
                : 'text-slate-600 dark:text-slate-300'
            )}
          >
            {isFr ? 'Avant : Logs bruts' : 'Before: Raw Logs'}
          </button>
          <button
            type="button"
            onClick={() => setView('after')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer',
              view === 'after'
                ? 'bg-[#155DFC] text-white'
                : 'text-slate-600 dark:text-slate-300'
            )}
          >
            {isFr ? 'Après : Vue claire' : 'After: Clear View'}
          </button>
        </div>
      </div>

      {view === 'before' ? (
        <div className="rounded-xl bg-[#07132E] p-4 font-mono text-[11px] leading-relaxed text-slate-300">
          <p className="text-rose-400">2026-11-19T14:21:02Z GET /v2/s/9842/avail?tok=eyJ... 429 412ms 18422B ip=185.42.9.12</p>
          <p className="text-amber-300">2026-11-19T14:21:02Z GET /v2/s/9842/avail?tok=eyJ... 200 389ms 19104B ip=185.42.9.12</p>
          <p className="text-rose-400">2026-11-19T14:21:03Z GET /v2/p/331/prc?key=sk_99... 401 48ms 512B ip=91.198.17.4</p>
          <p className="text-slate-400">2026-11-19T14:21:04Z POST /v2/wh/disp cid=9a82f1 502 1840ms 1210B retry=3</p>
          <p className="mt-2 border-t border-white/10 pt-2 text-xs font-sans text-amber-300">
            {isFr
              ? 'Difficile à interpréter pour les équipes Relation Client, Produit ou Direction.'
              : 'Hard to read for Customer Success, Product, Operations, or Executive teams.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900/60 dark:bg-amber-950/25">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              {isFr ? 'Pic d’activité détecté' : 'Traffic Spike Detected'}
            </span>
            <p className="mt-1.5 text-sm font-semibold text-[#081A44] dark:text-white">
              Riviera Boat Charters
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              {isFr
                ? '+185 % sur les disponibilités par rapport aux 7 derniers jours. Secrets masqués automatiquement.'
                : '+185% availability traffic vs. 7-day baseline. Credentials automatically redacted.'}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/25">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {isFr ? 'Action recommandée' : 'Recommended Next Step'}
            </span>
            <p className="mt-1.5 text-sm font-semibold text-[#081A44] dark:text-white">
              {isFr ? 'Vérifier la synchronisation OTA' : 'Review OTA Sync Cadence'}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              {isFr
                ? 'Confirmez la fréquence avec le partenaire ou testez une limite sans risque.'
                : 'Confirm polling schedule with the partner or test a safe policy simulation.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Multi-Seller Attribution Network SVG Illustration
 */
export function MultiSellerNetworkIllustration() {
  const locale = useLocale();
  const isFr = locale === 'fr';

  return (
    <svg
      viewBox="0 0 560 230"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={isFr ? 'Attribution multi-vendeurs distincte' : 'Distinct Multi-Seller Attribution'}
      className="h-auto w-full rounded-2xl border border-slate-200 bg-[#081A44] p-2 dark:border-[#1D315C]"
    >
      <defs>
        <linearGradient id="ms-line" x1="150" y1="115" x2="380" y2="115" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#155DFC" />
          <stop offset="100%" stopColor="#16D5F3" />
        </linearGradient>
      </defs>
      {/* Subtle Grid */}
      <g stroke="#16D5F3" strokeOpacity="0.08" strokeWidth="1">
        <line x1="0" y1="57" x2="560" y2="57" />
        <line x1="0" y1="115" x2="560" y2="115" />
        <line x1="0" y1="173" x2="560" y2="173" />
      </g>

      {/* Connector Paths */}
      <path d="M168 115 C225 115, 225 46, 266 46" stroke="url(#ms-line)" strokeWidth="2.5" strokeDasharray="5 4" />
      <path d="M168 115 L266 115" stroke="url(#ms-line)" strokeWidth="2.5" />
      <path d="M168 115 C225 115, 225 184, 266 184" stroke="url(#ms-line)" strokeWidth="2.5" strokeDasharray="5 4" />

      {/* Left Node: Multi-Seller API Consumer */}
      <rect x="18" y="72" width="150" height="86" rx="14" fill="#0F265C" stroke="#16D5F3" strokeOpacity="0.45" />
      <text x="32" y="96" fill="#16D5F3" fontSize="10" fontWeight="700" fontFamily="Inter, sans-serif">
        {isFr ? 'CONSOMMATEUR API' : 'API CONSUMER'}
      </text>
      <text x="32" y="117" fill="#F8FAFF" fontSize="13" fontWeight="600" fontFamily="Inter, sans-serif">
        EuroPass OTA
      </text>
      <text x="32" y="137" fill="#94A3B8" fontSize="10" fontFamily="Inter, sans-serif">
        {isFr ? 'Client multi-vendeurs' : 'Multi-seller client'}
      </text>

      {/* Center Hub Badge */}
      <circle cx="218" cy="115" r="18" fill="#155DFC" stroke="#16D5F3" strokeWidth="2" />
      <text x="218" y="119" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700" fontFamily="Inter, sans-serif">
        HUB
      </text>

      {/* Right Nodes: 3 Distinct Sellers */}
      {[
        { y: 18, name: 'Riviera Boat Charters', tag: isFr ? '+185 % Dispo.' : '+185% Avail.', color: '#F59E0B' },
        { y: 87, name: 'MetroWalks Paris', tag: isFr ? 'Actif · Sain 96/100' : 'Active · Healthy 96', color: '#10B981' },
        { y: 156, name: 'Atrium Fine Arts', tag: isFr ? 'Quota 24 %' : 'Quota 24%', color: '#16D5F3' },
      ].map((s, idx) => (
        <g key={idx}>
          <rect x="266" y={s.y} width="276" height="56" rx="12" fill="#0C1F4A" stroke="#1E3A7A" />
          <circle cx="286" cy={s.y + 28} r="5" fill={s.color} />
          <text x="302" y={s.y + 24} fill="#F8FAFF" fontSize="12.5" fontWeight="600" fontFamily="Inter, sans-serif">
            {s.name}
          </text>
          <text x="302" y={s.y + 42} fill="#CBD5E1" fontSize="10.5" fontFamily="Inter, sans-serif">
            {s.tag}
          </text>
        </g>
      ))}
    </svg>
  );
}

/**
 * Anomaly Baseline Radar SVG Illustration
 */
export function AnomalyRadarIllustration() {
  const locale = useLocale();
  const isFr = locale === 'fr';

  return (
    <svg
      viewBox="0 0 540 210"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={isFr ? 'Détection d’anomalie par référence glissante' : 'Rolling Baseline Anomaly Detection'}
      className="h-auto w-full rounded-2xl border border-slate-200 bg-white dark:border-[#1D315C] dark:bg-[#08142E]"
    >
      {/* Normal tolerance band */}
      <rect x="44" y="102" width="460" height="48" rx="8" fill="#155DFC" fillOpacity="0.09" />
      <line x1="44" y1="126" x2="504" y2="126" stroke="#155DFC" strokeDasharray="4 4" strokeOpacity="0.55" />
      <text x="52" y="116" fill="#64748B" fontSize="10" fontFamily="Inter, sans-serif">
        {isFr ? 'Zone habituelle (moyenne glissante 7 jours)' : 'Normal operating band (7-day rolling average)'}
      </text>

      {/* Traffic Curve with Spike */}
      <path
        d="M44 134 C96 128, 138 136, 188 122 C238 112, 276 130, 326 118 C362 110, 382 42, 408 42 C434 42, 452 104, 504 114"
        stroke="#155DFC"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />

      {/* Anomaly Marker */}
      <circle cx="408" cy="42" r="14" fill="#F59E0B" fillOpacity="0.2" />
      <circle cx="408" cy="42" r="6" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2" />

      {/* Plain-Language Callout */}
      <rect x="218" y="16" width="166" height="46" rx="10" fill="#081A44" />
      <text x="230" y="34" fill="#16D5F3" fontSize="10" fontWeight="700" fontFamily="Inter, sans-serif">
        {isFr ? 'ANOMALIE DÉTECTÉE' : 'ANOMALY DETECTED'}
      </text>
      <text x="230" y="50" fill="#F8FAFF" fontSize="11" fontWeight="500" fontFamily="Inter, sans-serif">
        {isFr ? 'Pic ×3,4 vs habitude' : '3.4× above baseline'}
      </text>

      {/* Axis labels */}
      <text x="44" y="182" fill="#94A3B8" fontSize="10" fontFamily="Inter, sans-serif">J-6</text>
      <text x="158" y="182" fill="#94A3B8" fontSize="10" fontFamily="Inter, sans-serif">J-4</text>
      <text x="280" y="182" fill="#94A3B8" fontSize="10" fontFamily="Inter, sans-serif">J-2</text>
      <text x="394" y="182" fill="#F59E0B" fontSize="10" fontWeight="700" fontFamily="Inter, sans-serif">
        {isFr ? 'Aujourd’hui' : 'Today'}
      </text>
    </svg>
  );
}
