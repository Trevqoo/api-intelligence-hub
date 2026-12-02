import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { MarketingHeader } from '@/components/marketing/MarketingHeader';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';
import { InteractivePolicyPreview } from '@/components/marketing/InteractiveMarketingPreviews';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

export default async function FeaturesPage() {
  const t = await getTranslations('marketing');
  const items = t.raw('features.items') as Array<{ title: string; description: string }>;

  return (
    <div className="min-h-screen bg-[var(--surface-bg)]">
      <MarketingHeader />
      <main className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
            {t('features.eyebrow')}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-4xl">
            {t('subpages.featuresTitle')}
          </h1>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-300">{t('subpages.featuresSubtitle')}</p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item, idx) => (
            <Card key={idx}>
              <CardHeader>
                <CheckCircle2 className="h-5 w-5 text-[#155DFC] dark:text-[#16D5F3]" />
                <CardTitle className="mt-2">{item.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {item.description}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid items-center gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold text-[#081A44] dark:text-[#F8FAFF]">{t('policyPreview.title')}</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {t('policyPreview.subtitle')}
            </p>
            <div className="mt-5">
              <Link href="/demo">
                <Button variant="primary">
                  {t('hero.secondaryCta')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
          <InteractivePolicyPreview />
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
