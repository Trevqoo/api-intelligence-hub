import { getTranslations } from 'next-intl/server';
import { MarketingHeader } from '@/components/marketing/MarketingHeader';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';
import { HelpCenterContent } from '@/components/docs/HelpCenterContent';

export default async function DocsPage() {
  const t = await getTranslations('modules.docs');

  return (
    <div className="min-h-screen bg-[var(--surface-bg)]">
      <MarketingHeader />
      <main className="mx-auto max-w-7xl space-y-8 px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
            Documentation
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-4xl">
            {t('title')}
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300">{t('subtitle')}</p>
        </div>
        <HelpCenterContent />
      </main>
      <MarketingFooter />
    </div>
  );
}
