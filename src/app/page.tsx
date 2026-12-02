import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import {
  ArrowRight,
  Play,
  Activity,
  Users,
  BellRing,
  HeartPulse,
  SlidersHorizontal,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Lock,
  EyeOff,
  KeyRound,
  FileCheck2,
} from 'lucide-react';
import { MarketingHeader } from '@/components/marketing/MarketingHeader';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';
import { HeroPipelineDiagram } from '@/components/marketing/HeroPipelineDiagram';
import {
  InteractivePolicyPreview,
  FaqAccordion,
} from '@/components/marketing/InteractiveMarketingPreviews';
import {
  AnomalyRadarIllustration,
  HealthScoreRing,
  LogToClarityIllustration,
  MultiSellerNetworkIllustration,
} from '@/components/visuals/Illustrations';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { formatPct } from '@/lib/i18n-helpers';

const FEATURE_ICONS = [Users, HeartPulse, Activity, BellRing, SlidersHorizontal, Sparkles];
const SECURITY_ICONS = [Lock, EyeOff, KeyRound, FileCheck2];

export default async function HomePage() {
  const t = await getTranslations('marketing');
  const locale = await getLocale();
  const isFr = locale === 'fr';

  const problemCards = t.raw('problem.cards') as Array<{ title: string; description: string }>;
  const howSteps = t.raw('howItWorks.steps') as Array<{ num: string; title: string; description: string }>;
  const featureItems = t.raw('features.items') as Array<{ title: string; description: string }>;
  const securityItems = t.raw('securitySection.items') as Array<{ title: string; description: string }>;
  const faqItems = t.raw('faq.items') as Array<{ q: string; a: string }>;

  return (
    <div className="min-h-screen bg-[var(--surface-bg)] text-[var(--text-primary)]">
      <MarketingHeader />

      <main>
        {/* HERO — Calibrated cleanly for crisp 1440x900 above-the-fold composition */}
        <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-[#1D315C]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[380px] bg-[radial-gradient(ellipse_at_top,rgba(21,93,252,0.11),transparent_68%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(22,213,243,0.12),transparent_65%)]"
          />
          <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-9 sm:px-6 lg:px-8 lg:pb-16 lg:pt-11">
            <div className="mx-auto max-w-3xl text-center">
              <Badge tone="blue" dot className="px-3 py-1 text-xs">
                {t('hero.eyebrow')}
              </Badge>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-5xl lg:text-[50px] lg:leading-[1.08]">
                {t('hero.headline')}
              </h1>
              <p className="mx-auto mt-3.5 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {t('hero.subheadline')}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link href="/demo">
                  <Button variant="primary" size="lg">
                    <Play className="h-4 w-4" />
                    {t('hero.secondaryCta')}
                  </Button>
                </Link>
                <Link href="/auth/sign-up">
                  <Button variant="outline" size="lg">
                    {t('hero.primaryCta')}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{t('hero.trustLine')}</p>
            </div>

            <div className="mt-8">
              <HeroPipelineDiagram />
            </div>
          </div>
        </section>

        {/* THE PROBLEM + INTERACTIVE BEFORE/AFTER ILLUSTRATION */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
                {t('problem.eyebrow')}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-3xl">
                {t('problem.title')}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                {t('problem.subtitle')}
              </p>
            </div>
            <div className="lg:col-span-7">
              <LogToClarityIllustration />
            </div>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {problemCards.map((card, i) => (
              <div
                key={i}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-[#1D315C] dark:bg-[#0B1733]"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-bold text-[#081A44] dark:bg-[#102044] dark:text-[#16D5F3]">
                  0{i + 1}
                </span>
                <h3 className="mt-4 text-base font-semibold text-[#081A44] dark:text-[#F8FAFF]">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{card.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="border-y border-slate-200/80 bg-white py-16 dark:border-[#1D315C] dark:bg-[#07122B] lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
                {t('howItWorks.eyebrow')}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-3xl">
                {t('howItWorks.title')}
              </h2>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {howSteps.map((step) => (
                <div
                  key={step.num}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-[#F8FAFF] p-5 dark:border-[#1D315C] dark:bg-[#0B1733]"
                >
                  <span className="font-mono text-xs font-bold text-[#155DFC] dark:text-[#16D5F3]">{step.num}</span>
                  <h3 className="mt-2 text-base font-semibold text-[#081A44] dark:text-[#F8FAFF]">{step.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PRODUCT FEATURES */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
              {t('features.eyebrow')}
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-3xl">
              {t('features.title')}
            </h2>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 sm:text-base">{t('features.subtitle')}</p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featureItems.map((item, i) => {
              const Icon = FEATURE_ICONS[i % FEATURE_ICONS.length];
              return (
                <div
                  key={i}
                  className="group rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:border-blue-300 hover:shadow-md dark:border-[#1D315C] dark:bg-[#0B1733] dark:hover:border-[#16D5F3]/50"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#081A44] dark:text-[#F8FAFF]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* SELLER INTELLIGENCE + INTELLIGENT ALERTS SHOWCASE WITH CUSTOM ILLUSTRATIONS */}
        <section className="border-y border-slate-200/80 bg-white py-16 dark:border-[#1D315C] dark:bg-[#07122B] lg:py-20">
          <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6 lg:px-8">
            {/* Seller Intelligence */}
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
                  {t('sellerPreview.eyebrow')}
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-3xl">
                  {t('sellerPreview.title')}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {t('sellerPreview.subtitle')}
                </p>
                <div className="mt-5">
                  <Link href="/demo/sellers">
                    <Button variant="outline" size="sm">
                      {t('demoCta.cta')}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
              <div className="space-y-4 lg:col-span-7">
                <MultiSellerNetworkIllustration />
                <div className="rounded-2xl border border-slate-200 bg-[#F8FAFF] p-5 dark:border-[#1D315C] dark:bg-[#0B1733]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone="amber" dot>{t('sellerPreview.exampleLabel')}</Badge>
                    <span className="font-mono text-xs text-slate-500">SLR-004 · API v2</span>
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-[#081A44] dark:text-[#F8FAFF]">
                    {t('sellerPreview.exampleHeadline')}
                  </p>
                  <p className="mt-2 flex items-start gap-2 rounded-xl border border-blue-200/80 bg-blue-50/70 p-3 text-xs text-[#081A44] dark:border-blue-900/60 dark:bg-[#102044] dark:text-slate-100">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#155DFC] dark:text-[#16D5F3]" />
                    {t('sellerPreview.exampleAction')}
                  </p>
                </div>
              </div>
            </div>

            {/* Intelligent Alerts */}
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="order-2 space-y-4 lg:order-1 lg:col-span-7">
                <AnomalyRadarIllustration />
                <div className="rounded-2xl border border-slate-200 bg-[#F8FAFF] p-5 dark:border-[#1D315C] dark:bg-[#0B1733]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone="rose" dot>{t('alertPreview.badge')}</Badge>
                    <span className="text-xs font-medium text-slate-500">
                      {isFr ? 'Règle : Pic d’échecs d’authentification' : 'Rule: Authentication Failure Burst'}
                    </span>
                  </div>
                  <h3 className="mt-2.5 flex items-center gap-2 text-base font-semibold text-[#081A44] dark:text-[#F8FAFF]">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    {t('alertPreview.alertTitle')}
                  </h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-[#1D315C] dark:bg-[#08142E]">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#155DFC] dark:text-[#16D5F3]">
                        {t('alertPreview.what')}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {t('alertPreview.whatText')}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-[#1D315C] dark:bg-[#08142E]">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#155DFC] dark:text-[#16D5F3]">
                        {t('alertPreview.why')}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {t('alertPreview.whyText')}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-[#1D315C] dark:bg-[#08142E]">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        {t('alertPreview.next')}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {t('alertPreview.nextText')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="order-1 lg:order-2 lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
                  {t('alertPreview.eyebrow')}
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-3xl">
                  {t('alertPreview.title')}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {t('alertPreview.subtitle')}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* HEALTH ANALYTICS (WITH ANIMATED RING) & POLICY SIMULATION */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-2">
            {/* API Health Preview */}
            <div className="flex flex-col justify-between space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
                  {t('healthPreview.eyebrow')}
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-3xl">
                  {t('healthPreview.title')}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {t('healthPreview.subtitle')}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#1D315C] dark:bg-[#0B1733]">
                <div className="flex flex-col items-center gap-6 sm:flex-row">
                  <HealthScoreRing score={94} status="healthy" size={136} />
                  <div className="grid flex-1 grid-cols-2 gap-3 w-full">
                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-[#1D315C] dark:bg-[#08142E]">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('healthPreview.metrics.successRate')}</p>
                      <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">{formatPct(98.4, locale)}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-[#1D315C] dark:bg-[#08142E]">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('healthPreview.metrics.p95Latency')}</p>
                      <p className="mt-1 text-xl font-bold text-[#081A44] dark:text-white">214 ms</p>
                    </div>
                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-[#1D315C] dark:bg-[#08142E]">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('healthPreview.metrics.authErrors')}</p>
                      <p className="mt-1 text-xl font-bold text-[#155DFC] dark:text-[#16D5F3]">{formatPct(0.6, locale)}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-[#1D315C] dark:bg-[#08142E]">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('healthPreview.metrics.freshness')}</p>
                      <p className="mt-1 text-xl font-bold text-[#081A44] dark:text-white">&lt; 1 min</p>
                    </div>
                  </div>
                </div>
                <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">{t('healthPreview.caveat')}</p>
              </div>
            </div>

            {/* Interactive Policy Simulator Preview */}
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
                  {t('policyPreview.eyebrow')}
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-3xl">
                  {t('policyPreview.title')}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {t('policyPreview.subtitle')}
                </p>
              </div>
              <InteractivePolicyPreview />
            </div>
          </div>
        </section>

        {/* INTERACTIVE DEMO CALLOUT */}
        <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-[#081A44] px-6 py-12 text-white shadow-xl sm:px-12 lg:py-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#16D5F3]/20 blur-3xl"
            />
            <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#16D5F3]">
                  {t('demoCta.eyebrow')}
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{t('demoCta.title')}</h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-200">{t('demoCta.subtitle')}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link href="/demo">
                  <Button variant="secondary" size="lg" className="bg-[#16D5F3] text-[#081A44] hover:bg-[#3CE0F8]">
                    <Play className="h-4 w-4" />
                    {t('demoCta.cta')}
                  </Button>
                </Link>
                <Link href="/auth/sign-up">
                  <Button variant="outline" size="lg" className="border-white/25 bg-white/10 text-white hover:bg-white/20">
                    {t('demoCta.secondary')}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECURITY & PRIVACY */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
              {t('securitySection.eyebrow')}
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-3xl">
              {t('securitySection.title')}
            </h2>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{t('securitySection.subtitle')}</p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {securityItems.map((item, i) => {
              const Icon = SECURITY_ICONS[i % SECURITY_ICONS.length];
              return (
                <div
                  key={i}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#1D315C] dark:bg-[#0B1733]"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-3.5 text-sm font-semibold text-[#081A44] dark:text-[#F8FAFF]">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-slate-200/80 bg-white py-16 dark:border-[#1D315C] dark:bg-[#07122B]">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
                {t('faq.eyebrow')}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-3xl">
                {t('faq.title')}
              </h2>
            </div>
            <div className="mt-8">
              <FaqAccordion items={faqItems} />
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm dark:border-[#1D315C] dark:bg-[#0B1733]">
            <ShieldCheck className="mx-auto h-9 w-9 text-[#155DFC] dark:text-[#16D5F3]" />
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-3xl">
              {t('finalCta.title')}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-600 dark:text-slate-300">
              {t('finalCta.subtitle')}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/demo">
                <Button variant="primary" size="lg">
                  <Play className="h-4 w-4" />
                  {t('finalCta.secondary')}
                </Button>
              </Link>
              <Link href="/auth/sign-up">
                <Button variant="outline" size="lg">
                  {t('finalCta.primary')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
