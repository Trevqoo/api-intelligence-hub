'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { AuthShell } from '@/components/auth/AuthShell';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function ForgotPasswordPage() {
  const t = useTranslations('auth.forgotPassword');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Request failed');
      } else {
        setSent(true);
        if (data.devResetUrl) setDevResetUrl(data.devResetUrl);
      }
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={t('title')} subtitle={t('subtitle')}>
      {sent ? (
        <div className="space-y-4">
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            {t('sent')}
          </p>
          {devResetUrl ? (
            <Link href={devResetUrl} className="block">
              <Button variant="primary" className="w-full">Open Reset Link (Local Dev)</Button>
            </Link>
          ) : null}
          <Link href="/auth/sign-in" className="block text-center text-xs font-medium text-[#155DFC]">
            {t('backToSignIn')}
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label={t('email')}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {error ? <p className="text-xs text-rose-600">{error}</p> : null}
          <Button type="submit" variant="primary" className="w-full" loading={loading}>
            {t('submit')}
          </Button>
          <div className="text-center">
            <Link href="/auth/sign-in" className="text-xs text-slate-500 hover:underline">
              {t('backToSignIn')}
            </Link>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
