import { getLocale, getTranslations } from 'next-intl/server';
import { MarketingHeader } from '@/components/marketing/MarketingHeader';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';

export default async function LegalPage() {
  const t = await getTranslations('marketing.subpages');
  const locale = await getLocale();
  const isFr = locale === 'fr';

  return (
    <div className="min-h-screen bg-[var(--surface-bg)]">
      <MarketingHeader />
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-14 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">
          {t('legalTitle')}
        </h1>
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-600 dark:border-[#1D315C] dark:bg-[#0B1733] dark:text-slate-300">
          <p>
            {isFr
              ? 'API Intelligence Hub est destiné exclusivement à la surveillance d\'infrastructures API autorisées par l\'organisation utilisatrice. Les utilisateurs doivent s\'assurer qu\'ils disposent des autorisations légales et contractuelles nécessaires avant d\'importer des journaux.'
              : 'API Intelligence Hub is intended solely for monitoring API infrastructure authorized by the subscribing organization. Users are responsible for ensuring legal and contractual authorization before ingesting telemetry.'}
          </p>
          <p>
            {isFr
              ? 'Les simulations de politiques et détections d\'anomalies fournissent des indicateurs techniques d\'aide à la décision. Elles ne constituent ni un avis juridique ni une preuve autonome d\'infraction contractuelle.'
              : 'Policy simulations and anomaly detections provide technical decision-support indicators. They do not constitute legal advice or standalone proof of contractual breach.'}
          </p>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
