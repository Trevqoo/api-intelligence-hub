import Link from 'next/link';
import { getTranslations, getLocale } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { MarketingHeader } from '@/components/marketing/MarketingHeader';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';
import { HeroPipelineDiagram } from '@/components/marketing/HeroPipelineDiagram';
import { Button } from '@/components/ui/Button';

export default async function HowItWorksPage() {
  const t = await getTranslations('marketing');
  const locale = await getLocale();
  const isFr = locale === 'fr';
  const steps = t.raw('howItWorks.steps') as Array<{ num: string; title: string; description: string }>;

  return (
    <div className="min-h-screen bg-[var(--surface-bg)]">
      <MarketingHeader />
      <main className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
            {t('howItWorks.eyebrow')}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-4xl">
            {t('subpages.howItWorksTitle')}
          </h1>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-300">{t('subpages.howItWorksSubtitle')}</p>
        </div>

        <div className="grid gap-5 md:grid-cols-5">
          {steps.map((s) => (
            <div
              key={s.num}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#1D315C] dark:bg-[#0B1733]"
            >
              <span className="font-mono text-xs font-bold text-[#155DFC] dark:text-[#16D5F3]">{s.num}</span>
              <h2 className="mt-2 text-base font-semibold text-[#081A44] dark:text-[#F8FAFF]">{s.title}</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{s.description}</p>
            </div>
          ))}
        </div>

        <HeroPipelineDiagram />

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#1D315C] dark:bg-[#0B1733]">
          <h2 className="text-lg font-semibold text-[#081A44] dark:text-[#F8FAFF]">
            {isFr ? 'Chaîne d\'ingestion en 9 étapes' : 'Nine-Stage Deterministic Ingestion Pipeline'}
          </h2>
          <p className="mt-2 font-mono text-xs text-[#155DFC] dark:text-[#16D5F3]">
            Collect → Validate → Normalize → Associate → Categorize → Aggregate → Analyze → Store → Display
          </p>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
            {isFr
              ? 'Les données sources (api_events) restent séparées des métriques dérivées (usage_metrics, health_metrics) afin que chaque indicateur puisse être vérifié directement face aux événements d\'origine.'
              : 'Raw normalized source records (api_events) remain cleanly separated from derived analytics (usage_metrics, health_metrics) so every dashboard statistic is verifiable directly against underlying records.'}
          </p>
          <div className="mt-5">
            <Link href="/auth/sign-up">
              <Button variant="primary">
                {t('hero.primaryCta')}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
