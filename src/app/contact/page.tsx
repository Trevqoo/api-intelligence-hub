'use client';

import React, { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { MarketingHeader } from '@/components/marketing/MarketingHeader';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Textarea, Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function ContactPage() {
  const t = useTranslations('marketing.subpages');
  const locale = useLocale();
  const isFr = locale === 'fr';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('onboarding');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || message.trim().length < 10) {
      setError(
        isFr
          ? 'Veuillez renseigner votre nom, une adresse e-mail valide et un message d\'au moins 10 caractères.'
          : 'Please provide your name, a valid email address, and a message of at least 10 characters.'
      );
      return;
    }
    setError('');
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[var(--surface-bg)]">
      <MarketingHeader />
      <main className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6 lg:px-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
            Contact
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">
            {t('contactTitle')}
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300">{t('contactSubtitle')}</p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>{isFr ? 'Envoyer une demande' : 'Send an Inquiry'}</CardTitle>
            </CardHeader>
            <CardContent>
              {submitted ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                  <div className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="h-5 w-5" />
                    {isFr ? 'Message enregistré localement' : 'Inquiry Recorded'}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed">
                    {isFr
                      ? 'Votre demande a été validée. En déploiement de production, configurez SMTP ou un webhook CRM dans les variables d\'environnement pour acheminer ces messages vers votre équipe support.'
                      : 'Your message was validated. In production deployment, configure SMTP or a support webhook in environment variables to route inquiries to your support desk.'}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <Input
                    label={isFr ? 'Nom complet' : 'Full name'}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    required
                  />
                  <Input
                    label={isFr ? 'Adresse e-mail professionnelle' : 'Work email'}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@company.com"
                    required
                  />
                  <Select
                    label={isFr ? 'Sujet' : 'Topic'}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  >
                    <option value="onboarding">{isFr ? 'Mise en place et onboarding' : 'Workspace Onboarding'}</option>
                    <option value="ingestion">{isFr ? 'Connecteurs et ingestion API' : 'Connectors & Log Ingestion'}</option>
                    <option value="security">{isFr ? 'Sécurité et conformité' : 'Security & Architecture'}</option>
                    <option value="enterprise">{isFr ? 'Déploiement entreprise' : 'Enterprise Deployment'}</option>
                  </Select>
                  <Textarea
                    label={isFr ? 'Message' : 'Message'}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      isFr
                        ? 'Décrivez votre environnement API et vos objectifs...'
                        : 'Tell us about your API environment and monitoring objectives...'
                    }
                    required
                  />
                  {error ? <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p> : null}
                  <Button type="submit" variant="primary">
                    {isFr ? 'Envoyer' : 'Submit Inquiry'}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{isFr ? 'Configuration support' : 'Support Configuration'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 text-[#155DFC] dark:text-[#16D5F3]" />
                <div>
                  <p className="font-semibold text-[#081A44] dark:text-white">
                    {isFr ? 'E-mail configurable' : 'Configurable Inbox'}
                  </p>
                  <p className="mt-0.5">support@api-intelligence-hub.local</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 text-[#155DFC] dark:text-[#16D5F3]" />
                <div>
                  <p className="font-semibold text-[#081A44] dark:text-white">
                    {isFr ? 'Confidentialité' : 'Privacy First'}
                  </p>
                  <p className="mt-0.5">
                    {isFr
                      ? 'Ne transmettez jamais de clés API, mots de passe ou données clients confidentielles dans ce formulaire.'
                      : 'Never include API keys, credentials, or confidential customer data in support messages.'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
