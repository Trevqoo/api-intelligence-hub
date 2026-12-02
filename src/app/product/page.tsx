import Link from 'next/link';
import { getTranslations, getLocale } from 'next-intl/server';
import { ArrowRight, Play, Layers, Shield, Cpu, BarChart3 } from 'lucide-react';
import { MarketingHeader } from '@/components/marketing/MarketingHeader';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';
import { HeroPipelineDiagram } from '@/components/marketing/HeroPipelineDiagram';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

export default async function ProductPage() {
  const t = await getTranslations('marketing');
  const locale = await getLocale();
  const isFr = locale === 'fr';

  const pillars = [
    {
      icon: Layers,
      title: isFr ? 'Télémétrie normalisée et fiable' : 'Normalized, Auditable Telemetry',
      body: isFr
        ? 'Collectez vos journaux API via CSV, JSON, JSONL ou webhooks authentifiés. Chaque requête est validée, expurgée des secrets, dédupliquée et classée en 14 catégories.'
        : 'Ingest API records through CSV, JSON, JSONL, or authenticated webhooks. Every request is validated, secret-redacted, deduplicated, and mapped across 14 categories.',
    },
    {
      icon: BarChart3,
      title: isFr ? 'Intelligence vendeurs et santé' : 'Seller & Operational Health Intelligence',
      body: isFr
        ? 'Suivez séparément le consommateur API et le vendeur accédé, consultez 10 onglets par vendeur et un score de santé 0–100 explicable.'
        : 'Separate API consumer identities from accessed sellers, explore 10 deep seller profile tabs, and review documented 0–100 health scores.',
    },
    {
      icon: Shield,
      title: isFr ? 'Anomalies, enquêtes et politiques' : 'Anomalies, Investigations & Policies',
      body: isFr
        ? 'Associez détection statistique et règles métier, enquêtez en équipe avec des notes persistantes et simulez vos quotas sur l\'historique réel.'
        : 'Pair statistical baselines with configurable rules, collaborate via persistent investigation notes, and simulate quota policies against historical events.',
    },
    {
      icon: Cpu,
      title: isFr ? 'Assistant IA basé sur les preuves' : 'Evidence-Backed AI Assistant',
      body: isFr
        ? 'Interrogez vos données en français ou en anglais à partir de requêtes déterministes isolées par organisation, avec mode autonome sans clé externe.'
        : 'Query your organization data in English or French via tenant-scoped deterministic tools — fully functional with or without an external LLM key.',
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--surface-bg)]">
      <MarketingHeader />
      <main className="mx-auto max-w-7xl space-y-14 px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
            {isFr ? 'Vue produit' : 'Product Overview'}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-4xl">
            {t('subpages.productTitle')}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {t('subpages.productSubtitle')}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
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
        </div>

        <HeroPipelineDiagram />

        <div className="grid gap-5 md:grid-cols-2">
          {pillars.map((p, idx) => {
            const Icon = p.icon;
            return (
              <Card key={idx}>
                <CardHeader>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="mt-3">{p.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {p.body}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
