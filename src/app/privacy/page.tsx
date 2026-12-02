import { getLocale, getTranslations } from 'next-intl/server';
import { MarketingHeader } from '@/components/marketing/MarketingHeader';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';

export default async function PrivacyPage() {
  const t = await getTranslations('marketing.subpages');
  const locale = await getLocale();
  const isFr = locale === 'fr';

  return (
    <div className="min-h-screen bg-[var(--surface-bg)]">
      <MarketingHeader />
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-14 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">
          {t('privacyTitle')}
        </h1>
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-600 dark:border-[#1D315C] dark:bg-[#0B1733] dark:text-slate-300">
          <p>
            {isFr
              ? 'API Intelligence Hub est conçu selon les principes de minimisation des données et de respect du RGPD. Les organisations contrôlent leurs propres fenêtres de rétention et peuvent exporter ou supprimer leurs données depuis les paramètres d\'organisation.'
              : 'API Intelligence Hub is architected with data minimization and GDPR principles in mind. Organizations control their own retention schedules and may export or delete organization telemetry from Organization Settings.'}
          </p>
          <p>
            {isFr
              ? 'Les jetons d\'authentification, en-têtes Authorization, clés API et mots de passe détectés dans les journaux importés sont automatiquement remplacés par [REDACTED] avant stockage.'
              : 'Authentication tokens, Authorization headers, API keys, and passwords detected in imported API logs are automatically replaced with [REDACTED] prior to persistence.'}
          </p>
          <p>
            {isFr
              ? 'L\'environnement de démo publique repose exclusivement sur des données synthétiques fictives isolées des comptes clients réels.'
              : 'The public interactive demo runs exclusively on synthetic fictional datasets isolated from customer organization accounts.'}
          </p>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
