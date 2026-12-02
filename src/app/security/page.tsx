import { getTranslations, getLocale } from 'next-intl/server';
import { ShieldCheck, Lock, EyeOff, KeyRound, Database, FileCheck2 } from 'lucide-react';
import { MarketingHeader } from '@/components/marketing/MarketingHeader';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

export default async function SecurityPage() {
  const t = await getTranslations('marketing');
  const locale = await getLocale();
  const isFr = locale === 'fr';

  const controls = [
    {
      icon: Lock,
      title: isFr ? 'Authentification et sessions sécurisées' : 'Secure Authentication & Sessions',
      body: isFr
        ? 'Mots de passe hachés par scrypt avec sel aléatoire de 16 octets et comparaison à temps constant. Jetons de session opaques hachés SHA-256 en base, transmis via cookies HttpOnly et SameSite=Lax.'
        : 'Passwords hashed using per-user salted scrypt with timing-safe verification. Opaque session tokens are stored SHA-256 hashed in PostgreSQL and delivered via HttpOnly, SameSite=Lax cookies.',
    },
    {
      icon: Database,
      title: isFr ? 'Isolation stricte des organisations' : 'Strict Multi-Tenant Isolation',
      body: isFr
        ? 'Chaque table métier contient organization_id. Chaque route API vérifie la session, l\'appartenance à l\'organisation et le rôle RBAC côté serveur avant d\'exécuter toute requête.'
        : 'Every tenant table is scoped by organization_id. Every API route verifies authenticated session membership and RBAC permissions server-side before querying data.',
    },
    {
      icon: EyeOff,
      title: isFr ? 'Masquage automatique des identifiants' : 'Automatic Credential Redaction',
      body: isFr
        ? 'Les en-têtes Authorization, jetons Bearer, clés API et paramètres sensibles d\'URL sont remplacés par [REDACTED] durant la normalisation. Aucun secret brut n\'est exposé dans l\'interface.'
        : 'Authorization headers, bearer tokens, API keys, and sensitive URL query parameters are replaced with [REDACTED] during normalization. Raw secrets are never displayed in dashboards.',
    },
    {
      icon: KeyRound,
      title: isFr ? 'Protection des webhooks et fichiers' : 'Webhook & File Upload Protection',
      body: isFr
        ? 'Authentification Bearer dédiée par source de données, fenêtre anti-rejeu (±300 s), limitation de débit applicative, validation stricte de taille et d\'extension sur les imports.'
        : 'Per-data-source bearer secret verification, ±300s timestamp replay prevention, application-level rate limiting, and strict upload size and format validation.',
    },
    {
      icon: ShieldCheck,
      title: isFr ? 'Sécurité IA et anti-injection' : 'AI Safety & Prompt-Injection Defense',
      body: isFr
        ? 'L\'assistant IA n\'exécute jamais de SQL libre. Il s\'appuie uniquement sur des requêtes déterministes typées et cloisonnées, et assainit les champs issus des journaux.'
        : 'The AI assistant never executes unrestricted SQL. It calls strictly typed, tenant-scoped deterministic queries and sanitizes untrusted log fields prior to prompt assembly.',
    },
    {
      icon: FileCheck2,
      title: isFr ? 'Gouvernance RGPD et transparence' : 'GDPR Controls & Honest Reporting',
      body: isFr
        ? 'Durée de rétention configurable par organisation, export et suppression de données, journal d\'audit immuable et séparation complète entre la démo publique et les espaces clients.'
        : 'Configurable organization retention windows, export and deletion workflows, immutable audit logs, and full separation between the public demo sandbox and customer tenants.',
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--surface-bg)]">
      <MarketingHeader />
      <main className="mx-auto max-w-7xl space-y-10 px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#155DFC] dark:text-[#16D5F3]">
            {t('securitySection.eyebrow')}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF] sm:text-4xl">
            {t('subpages.securityTitle')}
          </h1>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-300">{t('subpages.securitySubtitle')}</p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {controls.map((c, i) => {
            const Icon = c.icon;
            return (
              <Card key={i}>
                <CardHeader>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="mt-3">{c.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {c.body}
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
