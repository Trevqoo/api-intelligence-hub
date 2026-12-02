import Link from 'next/link';
import { getTranslations, getLocale } from 'next-intl/server';
import { Users, Shield, Code2, Headphones, Briefcase, Compass } from 'lucide-react';
import { MarketingHeader } from '@/components/marketing/MarketingHeader';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

export default async function SolutionsPage() {
  const t = await getTranslations('marketing');
  const locale = await getLocale();
  const isFr = locale === 'fr';

  const teams = [
    {
      icon: Compass,
      title: isFr ? 'Plateformes de réservation et billetterie' : 'Booking, Ticketing & Experience Platforms',
      desc: isFr
        ? 'Surveillez les pics de requêtes de disponibilité, les synchronisations OTA multi-vendeurs et la fiabilité des réservations en temps réel.'
        : 'Monitor availability polling spikes, multi-seller OTA channel syncs, and booking endpoint reliability across tour, museum, and attraction sellers.',
    },
    {
      icon: Headphones,
      title: isFr ? 'Équipes Support & Succès Client' : 'Customer Support & Customer Success',
      desc: isFr
        ? 'Répondez aux partenaires en quelques secondes grâce aux fiches vendeurs en langage clair, sans solliciter l\'équipe d\'ingénierie pour chaque log.'
        : 'Answer partner questions in seconds with plain-language seller profiles and health factors — without escalating routine API inquiries to engineering.',
    },
    {
      icon: Shield,
      title: isFr ? 'Équipes Sécurité' : 'Security Teams',
      desc: isFr
        ? 'Détectez les séries d\'échecs 401/403, les exports volumineux inhabituels et les boucles de pagination tout en conservant une piste d\'audit complète.'
        : 'Surface 401/403 auth bursts, unusual bulk exports, and repetitive pagination loops with full evidence links and auditable investigation notes.',
    },
    {
      icon: Code2,
      title: isFr ? 'Équipes Ingénierie & API' : 'Engineering & Platform Teams',
      desc: isFr
        ? 'Suivez les latences P50/P95/P99, les codes 5xx, les webhooks en échec et simulez vos limites de débit avant toute mise en production.'
        : 'Track P50/P95/P99 latency, 5xx spikes, and webhook failures while simulating RPM and daily quotas against real stored events before rollout.',
    },
    {
      icon: Users,
      title: isFr ? 'Équipes Produit' : 'Product Teams',
      desc: isFr
        ? 'Identifiez les endpoints les plus adoptés, les versions d\'API utilisées par vos vendeurs et l\'évolution des usages fonctionnels.'
        : 'See which endpoint categories drive adoption, track API version migration across sellers, and measure integration growth over time.',
    },
    {
      icon: Briefcase,
      title: isFr ? 'Direction technique et exécutive' : 'Technical Management & Executives',
      desc: isFr
        ? 'Consultez des synthèses exécutives sourcées et exportez des rapports fiables sans statistiques inventées.'
        : 'Review evidence-backed executive summaries and export bilingual operational reports grounded strictly in verified telemetry.',
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--surface-bg)]">
      <MarketingHeader />
      <main className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
            {isFr ? 'Solutions par équipe' : 'Solutions by Team'}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-4xl">
            {t('subpages.solutionsTitle')}
          </h1>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-300">{t('subpages.solutionsSubtitle')}</p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {teams.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Card key={idx}>
                <CardHeader>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="mt-3">{item.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.desc}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="flex justify-center">
          <Link href="/demo">
            <Button variant="primary" size="lg">{t('hero.secondaryCta')}</Button>
          </Link>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
