'use client';

import React, { Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { CheckCircle2, MailCheck, AlertCircle } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { Button } from '@/components/ui/Button';

const noopSubscribe = () => () => {};
function getStoredDevVerifyUrl(): string | null {
  try {
    return sessionStorage.getItem('aih_dev_verify_url');
  } catch {
    return null;
  }
}

function VerifyEmailInner() {
  const t = useTranslations('auth.verifyEmail');
  const locale = useLocale();
  const isFr = locale === 'fr';
  const params = useSearchParams();
  const token = params.get('token');
  const email = params.get('email') || '';

  const [status, setStatus] = useState<'pending' | 'verifying' | 'verified' | 'error'>(
    token ? 'verifying' : 'pending'
  );
  const [error, setError] = useState('');
  const devUrl = useSyncExternalStore(noopSubscribe, getStoredDevVerifyUrl, () => null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setStatus('error');
          setError(data.error || 'Verification failed');
        } else {
          setStatus('verified');
          try {
            sessionStorage.removeItem('aih_dev_verify_url');
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {
        if (active) {
          setStatus('error');
          setError('Network error during verification.');
        }
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <AuthShell title={t('title')} subtitle={t('subtitle')}>
      {status === 'verified' ? (
        <div className="space-y-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#081A44] dark:text-white">{t('successTitle')}</h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{t('successBody')}</p>
          </div>
          <div className="flex flex-col gap-2">
            <Link href="/onboarding">
              <Button variant="primary" className="w-full">
                {t('continueToOnboarding')}
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="outline" className="w-full">
                {t('continueToDashboard')}
              </Button>
            </Link>
          </div>
        </div>
      ) : status === 'error' ? (
        <div className="space-y-4 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
          <p className="text-sm text-rose-700 dark:text-rose-300">{error}</p>
          <Link href="/auth/sign-in">
            <Button variant="outline" className="w-full">
              {isFr ? 'Retour à la connexion' : 'Back to Sign In'}
            </Button>
          </Link>
        </div>
      ) : status === 'verifying' ? (
        <p className="py-6 text-center text-sm text-slate-500">
          {isFr ? 'Vérification de votre adresse e-mail en cours…' : 'Verifying your email token...'}
        </p>
      ) : (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]">
            <MailCheck className="h-6 w-6" />
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-200">
            {t('pending', { email: email || (isFr ? 'votre boîte de réception' : 'your inbox') })}
          </p>
          {devUrl ? (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-left text-xs text-slate-700 dark:border-blue-900 dark:bg-[#102044] dark:text-slate-200">
              <p>{t('devNotice')}</p>
              <Link href={devUrl} className="mt-3 block">
                <Button variant="primary" className="w-full">
                  {t('verifyNow')}
                </Button>
              </Link>
            </div>
          ) : null}
          <Link href="/onboarding" className="block text-xs text-slate-500 hover:underline">
            {t('continueToOnboarding')}
          </Link>
        </div>
      )}
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading...</div>}>
      <VerifyEmailInner />
    </Suspense>
  );
}
