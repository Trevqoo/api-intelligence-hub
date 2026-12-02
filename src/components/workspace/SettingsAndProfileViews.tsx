'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import {
  ShieldCheck,
  Trash2,
  UserPlus,
  Download,
  KeyRound,
  CheckCircle2,
  Circle,
  Compass,
  Info,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useWorkspace } from './WorkspaceProvider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { Input, Select } from '@/components/ui/Input';
import { ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/providers/ToastProvider';
import { ROLES } from '@/lib/auth/rbac';
import { formatDateTime } from '@/lib/utils';
import { formatNum } from '@/lib/i18n-helpers';

const ROLE_EXPLANATIONS: Record<string, { en: string; fr: string }> = {
  ORG_ADMIN: {
    en: 'Full workspace control: settings, GDPR purge, team invites, and policy approval.',
    fr: 'Contrôle complet : paramètres, purge RGPD, invitations et approbation des politiques.',
  },
  SECURITY_ANALYST: {
    en: 'Manages alerts, anomaly scans, investigations, and policy simulations.',
    fr: 'Gère les alertes, analyses d’anomalies, enquêtes et simulations de politiques.',
  },
  TECHNICAL_ANALYST: {
    en: 'Connects log sources, edits classification rules, and inspects API health.',
    fr: 'Connecte les sources de logs, règle la classification et suit la santé API.',
  },
  CUSTOMER_SUCCESS: {
    en: 'Monitors seller profiles, acknowledges alerts, adds partner notes, exports reports.',
    fr: 'Suit les vendeurs, prend en compte les alertes, ajoute des notes et exporte les rapports.',
  },
  READ_ONLY_VIEWER: {
    en: 'Read-only visibility for leadership or auditors — cannot alter settings or data.',
    fr: 'Consultation uniquement pour la direction ou les auditeurs — aucune modification possible.',
  },
};

export function OrganizationSettingsView() {
  const { data, refresh } = useWorkspace();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const t = useTranslations('modules.settings');
  const tRoles = useTranslations('common.roles');
  const { notify } = useToast();

  const [tab, setTab] = useState('general');
  const [guideCollapsed, setGuideCollapsed] = useState(false);
  const [orgNameDraft, setOrgNameDraft] = useState<string | null>(null);
  const [retentionDraft, setRetentionDraft] = useState<string | null>(null);
  const orgName = orgNameDraft ?? data?.organization?.name ?? '';
  const retentionDays = retentionDraft ?? String(data?.organization?.retentionDays || 90);
  const [purgeConfirm, setPurgeConfirm] = useState(false);

  // Team members & invites
  const [members, setMembers] = useState<Array<{ membershipId: string; name: string; email: string; role: string }>>([]);
  const [invites, setInvites] = useState<Array<{ id: string; email: string; role: string; status: string }>>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('TECHNICAL_ANALYST');

  // Notification channels
  const [chanType, setChanType] = useState<'email' | 'slack' | 'webhook'>('slack');
  const [chanName, setChanName] = useState('');
  const [chanTarget, setChanTarget] = useState('');

  useEffect(() => {
    if (!data?.organization?.id) return;
    fetch(`/api/organizations/${data.organization.id}/members`)
      .then((r) => r.json())
      .then((json) => {
        if (json.members) setMembers(json.members);
        if (json.invitations) setInvites(json.invitations);
      })
      .catch(() => {});
  }, [data?.organization?.id]);

  if (!data?.organization) return null;

  // Dynamic Enterprise Setup Checklist computed from live PostgreSQL state
  const checklistSteps = [
    {
      id: 'org',
      done: Boolean(data.organization.name && data.organization.retentionDays >= 7),
      title: isFr ? '1. Identité & Rétention RGPD' : '1. Organization & GDPR Retention',
      desc: isFr
        ? 'Confirmez le nom de votre organisation et le nombre de jours de conservation des journaux.'
        : 'Confirm your organization name and how many days API telemetry is retained.',
      actionLabel: isFr ? 'Vérifier' : 'Review',
      onAction: () => setTab('general'),
    },
    {
      id: 'ingestion',
      done: data.analytics.kpis.totalRequests > 0 || (data.dataSources?.length || 0) > 0,
      title: isFr ? '2. Connecter vos journaux API' : '2. Connect API Log Sources',
      desc: isFr
        ? 'Importez un fichier CSV/JSON/JSONL ou créez un Webhook authentifié.'
        : 'Upload a CSV/JSON/JSONL export or create an authenticated ingestion Webhook.',
      actionLabel: isFr ? 'Aller à Ingestion' : 'Open Ingestion',
      href: '/dashboard/ingestion',
    },
    {
      id: 'team',
      done: members.length > 1 || invites.length > 0,
      title: isFr ? '3. Inviter votre équipe (RBAC)' : '3. Invite Team Members (RBAC)',
      desc: isFr
        ? 'Ajoutez vos collègues (Sécurité, Tech, Relation Client, Direction) avec le bon rôle.'
        : 'Invite Security, Engineering, Customer Success, or Read-Only stakeholders.',
      actionLabel: isFr ? 'Inviter' : 'Invite Team',
      onAction: () => setTab('team'),
    },
    {
      id: 'notifications',
      done: (data.notificationChannels?.length || 0) > 0,
      title: isFr ? '4. Activer vos canaux d’alerte' : '4. Configure Alert Channels',
      desc: isFr
        ? 'Ajoutez Slack, une liste e-mail ou un webhook pour recevoir les alertes prioritaires.'
        : 'Add Slack, an email list, or a webhook to receive high-severity alerts.',
      actionLabel: isFr ? 'Configurer' : 'Add Channel',
      onAction: () => setTab('notifications'),
    },
    {
      id: 'policies',
      done: (data.policies?.length || 0) > 0 || (data.simulations?.length || 0) > 0,
      title: isFr ? '5. Simuler votre première politique' : '5. Simulate First API Policy',
      desc: isFr
        ? 'Testez un seuil de débit ou de quota sur l’historique sans bloquer la production.'
        : 'Test a rate limit or quota threshold against history with zero production risk.',
      actionLabel: isFr ? 'Ouvrir Politiques' : 'Open Policies',
      href: '/dashboard/policies',
    },
  ];

  const completedSteps = checklistSteps.filter((s) => s.done).length;
  const completionPct = Math.round((completedSteps / checklistSteps.length) * 100);

  const saveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/workspace/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_org',
        name: orgName.trim(),
        retentionDays: Number(retentionDays) || 90,
      }),
    });
    if (res.ok) {
      setOrgNameDraft(null);
      setRetentionDraft(null);
      await refresh();
      notify({
        title: isFr ? 'Paramètres enregistrés' : 'Organization settings updated',
        variant: 'success',
      });
    } else {
      const j = await res.json().catch(() => ({}));
      notify({
        title: j.error || (isFr ? 'Rôle Administrateur requis' : 'Admin permission required'),
        variant: 'error',
      });
    }
  };

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.includes('@')) return;
    const res = await fetch(`/api/organizations/${data.organization!.id}/invitations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
    });
    const json = await res.json();
    if (res.ok) {
      setInviteEmail('');
      setInvites((prev) => [json.invitation, ...prev]);
      notify({
        title: isFr ? 'Invitation créée' : 'Team invitation created',
        description: json.inviteToken
          ? isFr
            ? `Jeton d’invitation : ${json.inviteToken}`
            : `Invite token: ${json.inviteToken}`
          : undefined,
        variant: 'success',
      });
    } else {
      notify({
        title: json.error || (isFr ? 'Impossible d’inviter ce membre' : 'Unable to invite member'),
        variant: 'error',
      });
    }
  };

  const addChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chanName.trim() || !chanTarget.trim()) return;
    const res = await fetch('/api/workspace/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_channel',
        channelType: chanType,
        name: chanName.trim(),
        target: chanTarget.trim(),
        throttleMinutes: 15,
      }),
    });
    if (res.ok) {
      setChanName('');
      setChanTarget('');
      await refresh();
      notify({
        title: isFr ? 'Canal d’alerte enregistré' : 'Notification channel added',
        variant: 'success',
      });
    }
  };

  const executePurge = async () => {
    const res = await fetch('/api/workspace/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'purge_expired_events' }),
    });
    const json = await res.json();
    setPurgeConfirm(false);
    if (res.ok) {
      await refresh();
      notify({
        title: isFr ? 'Purge RGPD effectuée' : 'Retention purge executed',
        description: isFr
          ? `${formatNum(json.deletedEventsCount, 'fr')} événement(s) expiré(s) supprimé(s).`
          : `${json.deletedEventsCount} expired event(s) removed.`,
        variant: 'info',
      });
    }
  };

  const exportGdprBundle = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            organization: data.organization,
            sellers: data.sellers,
            alerts: data.alerts,
            auditEvents: data.auditEvents,
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gdpr-org-export-${data.organization!.slug}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">{t('title')}</h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('subtitle')}</p>
        </div>
        <Link href="/dashboard/help">
          <Button variant="outline" size="sm">
            <Compass className="h-3.5 w-3.5" />
            {isFr ? 'Ouvrir le guide complet' : 'Open User Guide'}
          </Button>
        </Link>
      </div>

      {/* Live Guided Enterprise Setup Checklist */}
      <Card className="border-blue-200/80 bg-gradient-to-r from-blue-50/70 via-white to-cyan-50/40 dark:border-blue-900/60 dark:from-[#0E1E45] dark:via-[#0B1733] dark:to-[#0C1D3D]">
        <CardContent className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-[#155DFC] dark:text-[#16D5F3]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[#155DFC] dark:text-[#16D5F3]">
                  {isFr ? 'Assistant de mise en route entreprise' : 'Enterprise Setup Assistant'}
                </span>
                <Badge tone={completedSteps === checklistSteps.length ? 'emerald' : 'blue'}>
                  {completedSteps} / {checklistSteps.length} {isFr ? 'prêtes' : 'ready'} ({completionPct}
                  {isFr ? '\u00A0%' : '%'})
                </Badge>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {isFr
                  ? 'Suivez ces 5 étapes simples pour préparer votre espace organisationnel en toute sérénité.'
                  : 'Follow these 5 simple steps to get your organization workspace fully configured.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGuideCollapsed((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-white/70 hover:text-[#081A44] dark:text-slate-300 dark:hover:bg-[#102044] cursor-pointer"
            >
              {guideCollapsed
                ? isFr
                  ? 'Afficher la liste'
                  : 'Show checklist'
                : isFr
                  ? 'Réduire'
                  : 'Minimize'}
              {guideCollapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-[#102044]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#155DFC] to-[#16D5F3] transition-all duration-500"
              style={{ width: `${completionPct}%` }}
            />
          </div>

          {!guideCollapsed ? (
            <div className="mt-4 grid gap-2.5 md:grid-cols-2 lg:grid-cols-5">
              {checklistSteps.map((step) => (
                <div
                  key={step.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white/95 p-3.5 dark:border-[#1D315C] dark:bg-[#08142E]"
                >
                  <div>
                    <div className="flex items-start gap-2">
                      {step.done ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                      )}
                      <p className="text-xs font-semibold text-[#081A44] dark:text-white">{step.title}</p>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {step.desc}
                    </p>
                  </div>
                  <div className="mt-3">
                    {step.href ? (
                      <Link
                        href={step.href}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#155DFC] hover:underline dark:text-[#16D5F3]"
                      >
                        {step.actionLabel}
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={step.onAction}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#155DFC] hover:underline dark:text-[#16D5F3] cursor-pointer"
                      >
                        {step.actionLabel}
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Tabs
        activeId={tab}
        onChange={setTab}
        items={[
          { id: 'general', label: t('tabs.general') },
          { id: 'team', label: t('tabs.team'), count: members.length },
          { id: 'notifications', label: t('tabs.notifications') },
          { id: 'subscription', label: t('tabs.subscription') },
          { id: 'audit', label: t('tabs.audit'), count: data.auditEvents?.length || 0 },
        ]}
      />

      {tab === 'general' ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/70 p-3.5 text-xs text-slate-700 dark:border-blue-900/60 dark:bg-[#102044] dark:text-slate-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#155DFC] dark:text-[#16D5F3]" />
            <p>
              {isFr
                ? 'Que faire ici ? Vérifiez le nom officiel de votre organisation et choisissez combien de jours vos journaux API sont conservés (90 jours par défaut, recommandé entre 90 et 365 jours en entreprise). Vous pouvez exporter un dossier RGPD complet ou purger les données expirées à tout moment.'
                : 'What to do here: Confirm your official organization name and choose how many days API logs are retained (90 days default; 90–365 days is typical for enterprise compliance). You can export a GDPR governance bundle or purge expired events anytime.'}
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>{t('tabs.general')}</CardTitle></CardHeader>
              <CardContent>
                <form onSubmit={saveGeneral} className="space-y-4">
                  <Input
                    label={isFr ? "Nom de l'organisation" : 'Organization Name'}
                    value={orgName}
                    onChange={(e) => setOrgNameDraft(e.target.value)}
                  />
                  <Input
                    label={isFr ? 'Rétention des journaux (jours)' : 'Event Retention Period (days)'}
                    hint={
                      isFr
                        ? 'Les événements plus anciens que cette durée peuvent être purgés en conformité RGPD.'
                        : 'Events older than this window become eligible for GDPR retention purge.'
                    }
                    type="number"
                    min={7}
                    max={730}
                    value={retentionDays}
                    onChange={(e) => setRetentionDraft(e.target.value)}
                  />
                  <Button type="submit" variant="primary" size="sm">
                    {isFr ? 'Enregistrer les paramètres' : 'Save Changes'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{isFr ? 'Gouvernance des données & RGPD' : 'GDPR Data Governance'}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                <p>
                  {isFr
                    ? "Exportez les métadonnées d'organisation (vendeurs, alertes, journal d'audit) au format JSON ou appliquez la fenêtre de rétention configurée pour purger définitivement les événements expirés."
                    : 'Export organization governance records (sellers, alerts, audit trail) as JSON or apply your configured retention schedule to permanently remove expired telemetry.'}
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button variant="outline" size="sm" onClick={exportGdprBundle}>
                    <Download className="h-3.5 w-3.5" />
                    {isFr ? 'Exporter le dossier RGPD (JSON)' : 'Export GDPR Bundle'}
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setPurgeConfirm(true)}>
                    <Trash2 className="h-3.5 w-3.5" />
                    {isFr ? 'Purger les événements expirés' : 'Purge Expired Events'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {tab === 'team' ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/70 p-3.5 text-xs text-slate-700 dark:border-blue-900/60 dark:bg-[#102044] dark:text-slate-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#155DFC] dark:text-[#16D5F3]" />
            <p>
              {isFr
                ? 'Que faire ici ? Saisissez l’e-mail professionnel d’un collègue et choisissez son rôle selon le principe du moindre privilège. Consultez le guide des 5 rôles ci-dessous avant d’inviter.'
                : 'What to do here: Enter a colleague’s work email and assign the least-privilege role matching their job. Use the 5-role guide below to pick the right access level.'}
            </p>
          </div>

          <Card>
            <CardHeader><CardTitle>{t('tabs.team')}</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              <form onSubmit={sendInvite} className="grid gap-3 sm:grid-cols-3">
                <Input
                  label={isFr ? 'E-mail professionnel' : 'Invite Email'}
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="collegue@entreprise.com"
                  required
                />
                <Select
                  label={isFr ? 'Rôle attribué' : 'Role'}
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>{tRoles(r)}</option>
                  ))}
                </Select>
                <div className="flex items-end">
                  <Button type="submit" variant="primary" className="w-full">
                    <UserPlus className="h-4 w-4" />
                    {isFr ? 'Envoyer l’invitation' : 'Invite'}
                  </Button>
                </div>
              </form>

              {/* Plain-Language 5-Role Permissions Cheat Sheet */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-[#1D315C] dark:bg-[#08142E]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {isFr ? 'Guide rapide des 5 rôles' : 'Quick Guide to the 5 Roles'}
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {ROLES.map((r) => (
                    <div key={r} className="rounded-lg border border-slate-200/70 bg-white p-2.5 text-[11px] dark:border-[#1D315C] dark:bg-[#0B1733]">
                      <p className="font-semibold text-[#081A44] dark:text-white">{tRoles(r)}</p>
                      <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                        {isFr ? ROLE_EXPLANATIONS[r]?.fr : ROLE_EXPLANATIONS[r]?.en}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                {members.map((m) => (
                  <div
                    key={m.membershipId}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-[#1D315C]"
                  >
                    <div>
                      <p className="font-semibold text-[#081A44] dark:text-white">{m.name}</p>
                      <p className="text-slate-500">{m.email}</p>
                    </div>
                    <Badge tone="blue">{tRoles(m.role as Parameters<typeof tRoles>[0])}</Badge>
                  </div>
                ))}
                {invites.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between rounded-xl border border-dashed border-slate-300 p-3 text-xs dark:border-[#1D315C]"
                  >
                    <span>
                      {inv.email} ({isFr ? 'invitation en attente' : 'pending invite'})
                    </span>
                    <Badge tone="amber">{tRoles(inv.role as Parameters<typeof tRoles>[0])}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {tab === 'notifications' ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/70 p-3.5 text-xs text-slate-700 dark:border-blue-900/60 dark:bg-[#102044] dark:text-slate-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#155DFC] dark:text-[#16D5F3]" />
            <p>
              {isFr
                ? 'Que faire ici ? Ajoutez vos canaux de réception d’alertes (ex. un webhook Slack #alertes-api ou l’e-mail de votre équipe d’astreinte). Un délai anti-tempête de 15 minutes évite les doublons lors d’un pic.'
                : 'What to do here: Add where your team wants to receive priority alerts (e.g., a #api-alerts Slack webhook or on-call email alias). Built-in 15-minute storm throttling prevents alert fatigue.'}
            </p>
          </div>

          <Card>
            <CardHeader><CardTitle>{t('tabs.notifications')}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={addChannel} className="grid gap-3 sm:grid-cols-4">
                <Select
                  label={isFr ? 'Type de canal' : 'Channel'}
                  value={chanType}
                  onChange={(e) => setChanType(e.target.value as 'email' | 'slack' | 'webhook')}
                >
                  <option value="slack">Slack Webhook</option>
                  <option value="email">{isFr ? 'Liste de diffusion e-mail' : 'Email Distribution'}</option>
                  <option value="webhook">{isFr ? 'Webhook personnalisé' : 'Custom Webhook'}</option>
                </Select>
                <Input
                  label={isFr ? 'Nom du canal' : 'Name'}
                  value={chanName}
                  onChange={(e) => setChanName(e.target.value)}
                  placeholder="#alertes-api"
                />
                <Input
                  label={isFr ? 'URL ou adresse e-mail cible' : 'Target URL / Email'}
                  value={chanTarget}
                  onChange={(e) => setChanTarget(e.target.value)}
                  placeholder="https://hooks.slack.com/..."
                />
                <div className="flex items-end">
                  <Button type="submit" variant="primary" className="w-full">
                    {isFr ? 'Ajouter le canal' : 'Add Channel'}
                  </Button>
                </div>
              </form>
              <div className="space-y-2">
                {(data.notificationChannels || []).length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-[#1D315C]">
                    {isFr
                      ? 'Aucun canal configuré pour le moment. Ajoutez un canal ci-dessus pour activer la diffusion des alertes.'
                      : 'No notification channels configured yet. Add a channel above to route priority alerts.'}
                  </p>
                ) : (
                  (data.notificationChannels || []).map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-[#1D315C]"
                    >
                      <span>
                        <strong>{c.name}</strong> ({c.channelType}) ·{' '}
                        {isFr ? `Anti-tempête : ${c.throttleMinutes} min` : `Storm throttle: ${c.throttleMinutes}m`}
                      </span>
                      <Badge tone={c.isEnabled ? 'emerald' : 'neutral'}>
                        {c.isEnabled ? (isFr ? 'Activé' : 'Enabled') : isFr ? 'Désactivé' : 'Disabled'}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {tab === 'subscription' ? (
        <Card>
          <CardHeader><CardTitle>{t('tabs.subscription')}</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 dark:border-blue-900 dark:bg-[#102044]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#155DFC] dark:text-[#16D5F3]" />
              <p>{t('billingNotice')}</p>
            </div>
            {data.subscription ? (
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 p-4 dark:border-[#1D315C]">
                  <p className="text-slate-500">{isFr ? 'Offre active' : 'Plan Tier'}</p>
                  <p className="mt-1 text-base font-bold text-[#081A44] dark:text-white">
                    {data.subscription.planName}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-[#1D315C]">
                  <p className="text-slate-500">{isFr ? 'Quota mensuel d’événements' : 'Monthly Event Quota'}</p>
                  <p className="mt-1 text-base font-bold text-[#081A44] dark:text-white">
                    {formatNum(data.subscription.maxEventsPerMonth, locale)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-[#1D315C]">
                  <p className="text-slate-500">{isFr ? 'Fournisseur de facturation' : 'Billing Provider'}</p>
                  <p className="mt-1 text-base font-bold text-[#081A44] dark:text-white">
                    {data.subscription.billingProvider === 'unconfigured'
                      ? isFr
                        ? 'Non configuré (Évaluation)'
                        : 'Unconfigured (Evaluation)'
                      : data.subscription.billingProvider}
                  </p>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {tab === 'audit' ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/70 p-3.5 text-xs text-slate-700 dark:border-blue-900/60 dark:bg-[#102044] dark:text-slate-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#155DFC] dark:text-[#16D5F3]" />
            <p>
              {isFr
                ? 'Ce journal enregistre automatiquement chaque action importante (connexions, créations d’organisation, imports de logs, modifications de statut d’alerte, créations/approbations de politiques et purges RGPD) pour vos audits de sécurité.'
                : 'This immutable trail automatically logs key actions (sign-ins, organization updates, log imports, alert triage, policy approvals, and GDPR purges) for enterprise security audits.'}
            </p>
          </div>
          <Card>
            <CardHeader><CardTitle>{t('tabs.audit')}</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-[#1D315C]">
                    <th className="py-2">{isFr ? 'Horodatage' : 'Time'}</th>
                    <th className="py-2">{isFr ? 'Acteur' : 'Actor'}</th>
                    <th className="py-2">{isFr ? 'Action' : 'Action'}</th>
                    <th className="py-2">{isFr ? 'Cible' : 'Target'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1D315C]">
                  {(data.auditEvents || []).map((a) => (
                    <tr key={a.id}>
                      <td className="py-2 font-mono text-[11px]">{formatDateTime(a.createdAt, locale)}</td>
                      <td className="py-2">{a.actorName || (isFr ? 'Système' : 'System')}</td>
                      <td className="py-2 font-mono text-[#155DFC] dark:text-[#16D5F3]">{a.action}</td>
                      <td className="py-2 text-slate-500">
                        {a.targetType} {a.targetId ? `(${a.targetId.slice(0, 14)})` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <ConfirmDialog
        open={purgeConfirm}
        onClose={() => setPurgeConfirm(false)}
        onConfirm={executePurge}
        danger
        title={isFr ? 'Confirmer la purge des événements expirés' : 'Confirm Retention Purge'}
        description={
          isFr
            ? `Supprimer définitivement les événements de cette organisation plus anciens que ${retentionDays} jours ?`
            : `Permanently delete events in this organization older than ${retentionDays} days?`
        }
      />
    </div>
  );
}

export function ProfileSecurityView() {
  const { data, refresh } = useWorkspace();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const t = useTranslations('auth.profile');
  const { notify } = useToast();

  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const name = nameDraft ?? data?.currentUser?.name ?? '';
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [sessions, setSessions] = useState<Array<{ id: string; ipAddress: string | null; createdAt: string; isCurrent: boolean }>>([]);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((json) => {
        if (json.activeSessions) setSessions(json.activeSessions);
      })
      .catch(() => {});
  }, []);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/auth/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      setNameDraft(null);
      await refresh();
      notify({ title: isFr ? 'Profil enregistré' : 'Profile saved', variant: 'success' });
    }
  };

  const changePass = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const json = await res.json();
    if (res.ok) {
      setCurrentPassword('');
      setNewPassword('');
      notify({ title: isFr ? 'Mot de passe mis à jour' : 'Password updated', variant: 'success' });
    } else {
      notify({
        title: json.error || (isFr ? 'Échec de mise à jour du mot de passe' : 'Password update failed'),
        variant: 'error',
      });
    }
  };

  const revokeSession = async (id: string) => {
    await fetch(`/api/auth/sessions/${id}`, { method: 'DELETE' });
    setSessions((prev) => prev.filter((s) => s.id !== id));
    notify({ title: isFr ? 'Session révoquée' : 'Session revoked', variant: 'info' });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">{t('title')}</h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {isFr
            ? 'Gérez votre identité, renouvelez votre mot de passe et contrôlez vos appareils connectés.'
            : 'Manage your display name, rotate your password, and monitor active signed-in devices.'}
        </p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>{t('profileTab')}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={saveProfile} className="space-y-4">
              <Input label={t('name')} value={name} onChange={(e) => setNameDraft(e.target.value)} />
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">{data?.currentUser?.email}</span>
                <Badge tone={data?.currentUser?.emailVerifiedAt ? 'emerald' : 'amber'}>
                  {data?.currentUser?.emailVerifiedAt ? t('verified') : t('unverified')}
                </Badge>
              </div>
              <Button type="submit" variant="primary" size="sm">
                {isFr ? 'Enregistrer le profil' : 'Save Profile'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4" />
              {t('securityTab')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={changePass} className="space-y-3">
              <Input
                label={t('currentPassword')}
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
              <Input
                label={t('newPassword')}
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <Button type="submit" variant="primary" size="sm">{t('updatePassword')}</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>{t('activeSessions')}</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-[#1D315C]"
            >
              <div>
                <p className="font-semibold">
                  {s.isCurrent ? t('currentSession') : `Session ${s.id.slice(-6)}`}
                </p>
                <p className="text-slate-500">
                  IP : {s.ipAddress || 'local'} · {formatDateTime(s.createdAt, locale)}
                </p>
              </div>
              {!s.isCurrent ? (
                <Button variant="outline" size="xs" onClick={() => revokeSession(s.id)}>
                  {t('revokeSession')}
                </Button>
              ) : (
                <Badge tone="emerald">{isFr ? 'Active' : 'Active'}</Badge>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
