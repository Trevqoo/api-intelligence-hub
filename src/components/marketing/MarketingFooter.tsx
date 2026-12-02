import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { BrandLogo } from '@/components/brand/BrandLogo';

export function MarketingFooter() {
  const nav = useTranslations('common.nav');
  const footer = useTranslations('marketing.footer');
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-white dark:border-[#1D315C] dark:bg-[#07122B]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-4 md:col-span-1">
            <Link href="/" className="inline-flex">
              <BrandLogo size="sm" />
            </Link>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {footer('description')}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#081A44] dark:text-[#F8FAFF]">
              {footer('productCol')}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link href="/product" className="hover:text-[#155DFC] dark:hover:text-[#16D5F3]">{nav('product')}</Link></li>
              <li><Link href="/features" className="hover:text-[#155DFC] dark:hover:text-[#16D5F3]">{nav('features')}</Link></li>
              <li><Link href="/solutions" className="hover:text-[#155DFC] dark:hover:text-[#16D5F3]">{nav('solutions')}</Link></li>
              <li><Link href="/how-it-works" className="hover:text-[#155DFC] dark:hover:text-[#16D5F3]">{nav('howItWorks')}</Link></li>
              <li><Link href="/demo" className="hover:text-[#155DFC] dark:hover:text-[#16D5F3]">{nav('tryLiveDemo')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#081A44] dark:text-[#F8FAFF]">
              {footer('resourcesCol')}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link href="/docs" className="hover:text-[#155DFC] dark:hover:text-[#16D5F3]">{nav('documentation')}</Link></li>
              <li><Link href="/security" className="hover:text-[#155DFC] dark:hover:text-[#16D5F3]">{nav('security')}</Link></li>
              <li><Link href="/contact" className="hover:text-[#155DFC] dark:hover:text-[#16D5F3]">{nav('contact')}</Link></li>
              <li><Link href="/brand" className="hover:text-[#155DFC] dark:hover:text-[#16D5F3]">{nav('brandAssets')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#081A44] dark:text-[#F8FAFF]">
              {footer('legalCol')}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link href="/privacy" className="hover:text-[#155DFC] dark:hover:text-[#16D5F3]">{footer('privacy')}</Link></li>
              <li><Link href="/legal" className="hover:text-[#155DFC] dark:hover:text-[#16D5F3]">{footer('legal')}</Link></li>
              <li><Link href="/auth/sign-in" className="hover:text-[#155DFC] dark:hover:text-[#16D5F3]">{nav('signIn')}</Link></li>
              <li><Link href="/auth/sign-up" className="hover:text-[#155DFC] dark:hover:text-[#16D5F3]">{nav('getStarted')}</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-[#1D315C] dark:text-slate-400">
          <p>{footer('copyright', { year })}</p>
          <p>English (EN) · Français (FR)</p>
        </div>
      </div>
    </footer>
  );
}
