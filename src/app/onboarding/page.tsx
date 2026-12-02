'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { CheckCircle2, Building2, Target, Database, Sliders, Rocket, ArrowRight, ArrowLeft } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { LanguageToggle, ThemeToggle } from '@/components/ui/Controls';
import { Input, Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useTheme, type ThemeMode } from '@/components/providers/ThemeProvider';
import { cn } from '@/lib/utils';

const TOTAL_STEPS = 6;

export default function OnboardingPage() {
  const t = useTranslations('auth.onboarding');
  const common = useTranslations('common.actions');
  const locale = useLocale();
  const router = useRouter();
  const { setTheme } = useTheme();

  const [step, setStep] = useState(1);
  const [orgName, setOrgName] = useState('');
  const [industry, setIndustry] = useState('booking_ticketing');
  const [objective, setObjective] = useState('monitor_api_usage');
  const [dataSource, setDataSource] = useState<'upload_logs' | 'webhook' | 'authorized_provider' | 'starter_sample'>('upload_logs');
  const [preferredLocale, setPreferredLocale] = useState<'en' | 'fr'>(locale === 'fr' ? 'fr' : 'en');
  const [preferredTheme, setPreferredTheme] = useState<ThemeMode>('light');
  const [timezone, setTimezone] = useState('Europe/Paris');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const highlights = t.raw('steps.welcome.highlights') as string[];

  const handleLaunch = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: orgName.trim(),
          industry,
          objective,
          timezone,
          preferredLocale,
          preferredTheme,
          notificationsEnabled,
          starterMode: dataSource,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create organization');
        setSubmitting(false);
        return;
      }

      setTheme(preferredTheme);

      if (dataSource === 'starter_sample') {
        await fetch('/api/ingest/synthetic', { method: 'POST' }).catch(() => {});
      }

      const nextRoute =
        dataSource === 'upload_logs' || dataSource === 'webhook' || dataSource === 'authorized_provider'
          ? '/dashboard/ingestion'
          : '/dashboard';
      router.push(nextRoute);
      router.refresh();
    } catch {
      setError('Network error while creating organization.');
      setSubmitting(false);
    }
  };

  const canAdvance = step !== 2 || orgName.trim().length >= 2;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface-bg)]">
      <header className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-[#1D315C]">
        <BrandLogo size="sm" />
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-10">
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{t('stepLabel', { current: step, total: TOTAL_STEPS })}</span>
            <span>{Math.round((step / TOTAL_STEPS) * 100)}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#102044]">
            <div
              className="h-full rounded-full bg-[#155DFC] transition-all duration-300 dark:bg-[#16D5F3]"
              style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-lg shadow-blue-950/5 dark:border-[#1D315C] dark:bg-[#0B1733]">
          {step === 1 ? (
            <div className="space-y-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]">
                <Rocket className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#081A44] dark:text-white">{t('steps.welcome.title')}</h1>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{t('steps.welcome.subtitle')}</p>
              </div>
              <ul className="space-y-2.5">
                {highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#081A44] dark:text-white">{t('steps.organization.title')}</h1>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('steps.organization.subtitle')}</p>
              </div>
              <Input
                label={t('steps.organization.orgName')}
                placeholder={t('steps.organization.orgNamePlaceholder')}
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                required
              />
              <Select
                label={t('steps.organization.industry')}
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
              >
                <option value="booking_ticketing">{t('steps.organization.industries.booking_ticketing')}</option>
                <option value="marketplace">{t('steps.organization.industries.marketplace')}</option>
                <option value="saas">{t('steps.organization.industries.saas')}</option>
                <option value="ecommerce">{t('steps.organization.industries.ecommerce')}</option>
                <option value="infrastructure">{t('steps.organization.industries.infrastructure')}</option>
              </Select>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#081A44] dark:text-white">{t('steps.objective.title')}</h1>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('steps.objective.subtitle')}</p>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {(
                  [
                    'monitor_api_usage',
                    'improve_api_security',
                    'understand_integrations',
                    'manage_api_policies',
                    'investigate_anomalies',
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setObjective(opt)}
                    className={cn(
                      'rounded-xl border p-3.5 text-left text-sm font-medium transition-all cursor-pointer',
                      objective === opt
                        ? 'border-[#155DFC] bg-blue-50 text-[#081A44] dark:border-[#16D5F3] dark:bg-[#102044] dark:text-white'
                        : 'border-slate-200 hover:border-blue-300 dark:border-[#1D315C] dark:text-slate-200'
                    )}
                  >
                    {t(`steps.objective.options.${opt}`)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="space-y-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#081A44] dark:text-white">{t('steps.dataSource.title')}</h1>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('steps.dataSource.subtitle')}</p>
              </div>
              <div className="grid gap-3">
                {(['upload_logs', 'webhook', 'authorized_provider', 'starter_sample'] as const).map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setDataSource(src)}
                    className={cn(
                      'rounded-xl border p-4 text-left transition-all cursor-pointer',
                      dataSource === src
                        ? 'border-[#155DFC] bg-blue-50 dark:border-[#16D5F3] dark:bg-[#102044]'
                        : 'border-slate-200 hover:border-blue-300 dark:border-[#1D315C]'
                    )}
                  >
                    <p className="text-sm font-semibold text-[#081A44] dark:text-white">
                      {t(`steps.dataSource.options.${src}.title`)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {t(`steps.dataSource.options.${src}.desc`)}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {step === 5 ? (
            <div className="space-y-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]">
                <Sliders className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#081A44] dark:text-white">{t('steps.preferences.title')}</h1>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('steps.preferences.subtitle')}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label={t('steps.preferences.language')}
                  value={preferredLocale}
                  onChange={(e) => setPreferredLocale(e.target.value as 'en' | 'fr')}
                >
                  <option value="en">English</option>
                  <option value="fr">Français</option>
                </Select>
                <Select
                  label={t('steps.preferences.theme')}
                  value={preferredTheme}
                  onChange={(e) => setPreferredTheme(e.target.value as ThemeMode)}
                >
                  <option value="light">{locale === 'fr' ? 'Clair' : 'Light'}</option>
                  <option value="dark">{locale === 'fr' ? 'Sombre' : 'Dark'}</option>
                  <option value="system">{locale === 'fr' ? 'Système' : 'System'}</option>
                </Select>
              </div>
              <Select
                label={t('steps.preferences.timezone')}
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
              >
                <option value="UTC">UTC</option>
                <option value="Europe/Paris">Europe/Paris (CET)</option>
                <option value="Europe/Berlin">Europe/Berlin (CET)</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
              </Select>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notificationsEnabled}
                  onChange={(e) => setNotificationsEnabled(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#155DFC]"
                />
                {t('steps.preferences.notifications')}
              </label>
            </div>
          ) : null}

          {step === 6 ? (
            <div className="space-y-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#081A44] dark:text-white">{t('steps.launch.title')}</h1>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('steps.launch.subtitle')}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2 dark:border-[#1D315C] dark:bg-[#08142E]">
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('steps.organization.orgName')}</span>
                  <span className="font-semibold text-[#081A44] dark:text-white">{orgName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('steps.objective.title')}</span>
                  <span className="font-medium">{t(`steps.objective.options.${objective}`)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('steps.dataSource.title')}</span>
                  <span className="font-medium">{t(`steps.dataSource.options.${dataSource}.title`)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('steps.preferences.language')}</span>
                  <span className="font-medium uppercase">{preferredLocale}</span>
                </div>
              </div>
              {error ? <p className="text-xs text-rose-600">{error}</p> : null}
            </div>
          ) : null}

          <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5 dark:border-[#1D315C]">
            <Button
              variant="outline"
              disabled={step === 1 || submitting}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              {common('back')}
            </Button>

            {step < TOTAL_STEPS ? (
              <Button variant="primary" disabled={!canAdvance} onClick={() => setStep((s) => s + 1)}>
                {common('continue')}
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button variant="primary" loading={submitting} onClick={handleLaunch}>
                {t('steps.launch.cta')}
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
