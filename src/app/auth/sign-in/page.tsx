'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { AuthShell } from '@/components/auth/AuthShell';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function SignInPage() {
  const t = useTranslations('auth.signIn');
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/sign-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Sign-in failed');
        setLoading(false);
        return;
      }
      router.push(data.hasOrganization ? '/dashboard' : '/onboarding');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  return (
    <AuthShell title={t('title')} subtitle={t('subtitle')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={t('email')}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="alex@company.com"
          required
        />
        <div>
          <Input
            label={t('password')}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <div className="mt-1.5 text-right">
            <Link
              href="/auth/forgot-password"
              className="text-xs font-medium text-[#155DFC] hover:underline dark:text-[#16D5F3]"
            >
              {t('forgot')}
            </Link>
          </div>
        </div>

        {error ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        ) : null}

        <Button type="submit" variant="primary" className="w-full" loading={loading}>
          {t('submit')}
        </Button>
      </form>

      <div className="mt-6 space-y-2.5 border-t border-slate-200 pt-5 text-center text-xs text-slate-600 dark:border-[#1D315C] dark:text-slate-400">
        <p>
          {t('noAccount')}{' '}
          <Link href="/auth/sign-up" className="font-semibold text-[#155DFC] hover:underline dark:text-[#16D5F3]">
            {t('createAccount')}
          </Link>
        </p>
        <p>
          <Link href="/demo" className="font-medium text-slate-500 hover:text-[#155DFC] dark:text-slate-400">
            {t('orDemo')}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
