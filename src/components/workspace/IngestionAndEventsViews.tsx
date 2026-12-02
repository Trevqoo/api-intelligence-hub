'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  UploadCloud,
  Webhook,
  ShieldCheck,
  CheckCircle2,
  Copy,
  Download,
  PlugZap,
} from 'lucide-react';
import { useWorkspace } from './WorkspaceProvider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { Input, SearchInput, Select, Textarea } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Controls';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';
import { useToast } from '@/components/providers/ToastProvider';
import { OPERATION_CATEGORIES } from '@/lib/classification/classifier';
import { formatDateTime } from '@/lib/utils';

const SAMPLE_CSV = `timestamp,method,path,status,durationMs,responseBytes,consumerId,consumerName,sellerId,sellerName,environment
${new Date(Date.now() - 600_000).toISOString()},GET,/v2/sellers/SLR-CSV-1/availability?api_key=demo_secret_1,200,132,12400,ota_eu_01,EuroPass OTA,SLR-CSV-1,Seine Cruise Tours,production
${new Date(Date.now() - 540_000).toISOString()},POST,/v2/reservations,201,218,3400,ota_eu_01,EuroPass OTA,SLR-CSV-1,Seine Cruise Tours,production
${new Date(Date.now() - 480_000).toISOString()},GET,/v2/products/SLR-CSV-2/pricing,401,44,480,partner_sync_02,Nordic Channel Sync,SLR-CSV-2,Louvre Art Guides,production
${new Date(Date.now() - 420_000).toISOString()},GET,/v2/exports/catalog,200,480,58200,bi_export_01,Partner BI Sync,SLR-CSV-2,Louvre Art Guides,production
${new Date(Date.now() - 360_000).toISOString()},GET,/v2/custom-opaque-endpoint,200,98,1200,direct_web_01,Direct Widget,SLR-CSV-1,Seine Cruise Tours,production`;

const EXTERNAL_CONNECTORS = [
  { id: 'csv_upload', name: 'CSV Log Upload', status: 'connected', supported: true },
  { id: 'json_upload', name: 'JSON / JSONL Upload', status: 'connected', supported: true },
  { id: 'webhook', name: 'Authenticated Webhook Endpoint', status: 'connected', supported: true },
  { id: 'synthetic_demo', name: 'Synthetic Sample Generator', status: 'connected', supported: true },
  { id: 'cloudwatch', name: 'AWS CloudWatch Logs', status: 'unsupported', supported: false },
  { id: 'gcp_logging', name: 'Google Cloud Logging', status: 'unsupported', supported: false },
  { id: 'datadog', name: 'Datadog Log Exporter', status: 'unsupported', supported: false },
  { id: 'loki', name: 'Grafana Loki', status: 'unsupported', supported: false },
  { id: 'elastic', name: 'Elastic / OpenSearch', status: 'unsupported', supported: false },
  { id: 'opentelemetry', name: 'OpenTelemetry OTLP Collector', status: 'unsupported', supported: false },
] as const;

export function IngestionView() {
  const { data, loading, refresh } = useWorkspace();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const t = useTranslations('modules.ingestion');
  const tConn = useTranslations('common.connectorStatuses');
  const tCat = useTranslations('common.categories');
  const { notify } = useToast();

  const [tab, setTab] = useState('upload');
  const [format, setFormat] = useState<'csv' | 'json' | 'jsonl'>('csv');
  const [rawText, setRawText] = useState(SAMPLE_CSV);
  const [filename, setFilename] = useState('sample-api-logs.csv');
  const [uploading, setUploading] = useState(false);
  const [lastResult, setLastResult] = useState<{
    jobId: string;
    acceptedRows: number;
    duplicateRows: number;
    rejectedRows: number;
    anomaliesCreated: number;
  } | null>(null);

  // Webhook creation state
  const [whName, setWhName] = useState('Production Gateway Webhook');
  const [creatingWh, setCreatingWh] = useState(false);
  const [issuedSecret, setIssuedSecret] = useState<{ sourceId: string; secret: string } | null>(null);

  // Classification rule creation state
  const [ruleName, setRuleName] = useState('');
  const [rulePath, setRulePath] = useState('');
  const [ruleCategory, setRuleCategory] = useState('reservations');

  if (loading && !data) return <Skeleton className="h-96 w-full" />;

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFilename(file.name);
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.csv')) setFormat('csv');
    else if (lower.endsWith('.jsonl') || lower.endsWith('.ndjson')) setFormat('jsonl');
    else setFormat('json');
    const text = await file.text();
    setRawText(text);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      const res = await fetch('/api/ingest/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ format, filename, content: rawText }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify({ title: json.error || 'Upload failed', variant: 'error' });
      } else {
        setLastResult(json);
        await refresh();
        notify({
          title: isFr ? 'Import terminé' : 'Ingestion completed',
          description: `${json.acceptedRows} accepted, ${json.duplicateRows} duplicates, ${json.rejectedRows} rejected.`,
          variant: 'success',
        });
      }
    } finally {
      setUploading(false);
    }
  };

  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingWh(true);
    try {
      const res = await fetch('/api/workspace/ingestion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_source', name: whName, sourceType: 'webhook' }),
      });
      const json = await res.json();
      if (res.ok) {
        setIssuedSecret({ sourceId: json.dataSource.id, secret: json.oneTimeWebhookSecret });
        await refresh();
        notify({ title: isFr ? 'Webhook créé' : 'Webhook endpoint configured', variant: 'success' });
      }
    } finally {
      setCreatingWh(false);
    }
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim() || !rulePath.trim()) return;
    const res = await fetch('/api/workspace/ingestion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_rule',
        name: ruleName.trim(),
        pathPattern: rulePath.trim(),
        category: ruleCategory,
        priority: 15,
      }),
    });
    if (res.ok) {
      setRuleName('');
      setRulePath('');
      await refresh();
      notify({ title: isFr ? 'Règle enregistrée' : 'Classification rule saved', variant: 'success' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">{t('title')}</h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('subtitle')}</p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-slate-700 dark:border-blue-900/60 dark:bg-[#102044] dark:text-slate-200">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#155DFC] dark:text-[#16D5F3]" />
        <div>
          <p className="font-medium">{t('secretNotice')}</p>
          <p className="mt-0.5 text-slate-500 dark:text-slate-400">{t('supportedNote')}</p>
        </div>
      </div>

      <Tabs
        activeId={tab}
        onChange={setTab}
        items={[
          { id: 'upload', label: t('uploadTab') },
          { id: 'webhook', label: t('webhookTab') },
          { id: 'connectors', label: t('connectorsTab') },
          { id: 'rules', label: t('rulesTab'), count: data?.classificationRules?.length || 0 },
          { id: 'jobs', label: t('jobsTab'), count: data?.ingestionJobs?.length || 0 },
        ]}
      />

      {/* Tab 1: Upload */}
      {tab === 'upload' ? (
        <Card>
          <CardHeader><CardTitle>{t('uploadTab')}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {isFr ? 'Fichier (.csv, .json, .jsonl)' : 'Upload File (.csv, .json, .jsonl)'}
                  </label>
                  <input
                    type="file"
                    accept=".csv,.json,.jsonl,.ndjson"
                    onChange={handleFilePick}
                    className="mt-1.5 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#155DFC] hover:file:bg-blue-100 dark:text-slate-300"
                  />
                </div>
                <Select
                  label={isFr ? 'Format' : 'Format'}
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'csv' | 'json' | 'jsonl')}
                >
                  <option value="csv">CSV</option>
                  <option value="json">JSON</option>
                  <option value="jsonl">JSONL (NDJSON)</option>
                </Select>
                <Input
                  label={isFr ? 'Nom du lot' : 'Batch Filename'}
                  value={filename}
                  onChange={(e) => setFilename(e.target.value)}
                />
              </div>

              <Textarea
                label={isFr ? 'Aperçu / contenu brut à importer' : 'Payload Preview / Paste Raw Events'}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                className="min-h-[160px] font-mono text-xs"
              />

              <div className="flex flex-wrap gap-2">
                <Button type="submit" variant="primary" loading={uploading}>
                  <UploadCloud className="h-4 w-4" />
                  {isFr ? 'Valider, normaliser et importer' : 'Validate, Normalize & Import'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setFormat('csv');
                    setFilename('sample-api-logs.csv');
                    setRawText(SAMPLE_CSV);
                  }}
                >
                  {isFr ? 'Charger exemple CSV' : 'Load Sample CSV'}
                </Button>
              </div>
            </form>

            {lastResult ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4" />
                  Job {lastResult.jobId}
                </div>
                <p className="mt-1">
                  Accepted: <strong>{lastResult.acceptedRows}</strong> · Duplicates skipped:{' '}
                  <strong>{lastResult.duplicateRows}</strong> · Rejected: <strong>{lastResult.rejectedRows}</strong> ·
                  Alerts generated: <strong>{lastResult.anomaliesCreated}</strong>
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {/* Tab 2: Authenticated Webhook */}
      {tab === 'webhook' ? (
        <Card>
          <CardHeader><CardTitle>{t('webhookTab')}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleCreateWebhook} className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[220px]">
                <Input
                  label={isFr ? 'Nom de la source Webhook' : 'Webhook Data Source Name'}
                  value={whName}
                  onChange={(e) => setWhName(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" variant="primary" loading={creatingWh}>
                <Webhook className="h-4 w-4" />
                {isFr ? 'Générer une source et un secret' : 'Create Source & Issue Secret'}
              </Button>
            </form>

            {issuedSecret ? (
              <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs dark:border-amber-900/60 dark:bg-amber-950/30">
                <p className="font-semibold text-amber-900 dark:text-amber-200">
                  {isFr
                    ? 'Secret affiché une seule fois (seule l\'empreinte SHA-256 est stockée) :'
                    : 'One-time Webhook Secret (only SHA-256 hash is stored in PostgreSQL):'}
                </p>
                <div className="flex items-center justify-between gap-2 rounded-lg bg-[#081A44] px-3 py-2 font-mono text-cyan-200">
                  <span className="truncate">{issuedSecret.secret}</span>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(issuedSecret.secret)}
                    className="rounded p-1 hover:bg-white/10 cursor-pointer"
                    aria-label="Copy secret"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-lg bg-[#081A44] p-3 font-mono text-[11px] text-slate-200">
{`curl -X POST ${typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:3090'}/api/ingest/webhook \\
  -H "Content-Type: application/json" \\
  -H "X-AIH-Source-Id: ${issuedSecret.sourceId}" \\
  -H "Authorization: Bearer ${issuedSecret.secret}" \\
  -d '{"events":[{"timestamp":"${new Date().toISOString()}","method":"GET","path":"/v2/sellers/SLR-1/availability","status":200,"durationMs":118}]}'`}
                </pre>
              </div>
            ) : null}

            <div className="space-y-2">
              {(data?.dataSources || []).map((ds) => (
                <div key={ds.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs dark:border-[#1D315C]">
                  <div>
                    <p className="font-semibold text-[#081A44] dark:text-white">{ds.name}</p>
                    <p className="font-mono text-[11px] text-slate-500">
                      ID: {ds.id} · {ds.sourceType} {ds.webhookKeyPrefix ? `· Key: ${ds.webhookKeyPrefix}...` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">{ds.totalEventsIngested} events</span>
                    <Badge tone={ds.status === 'connected' ? 'emerald' : ds.status === 'unsupported' ? 'neutral' : 'amber'}>
                      {tConn(ds.status as Parameters<typeof tConn>[0])}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Tab 3: Universal API Connector Catalog */}
      {tab === 'connectors' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EXTERNAL_CONNECTORS.map((c) => (
            <Card key={c.id}>
              <CardContent className="flex h-full flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <PlugZap className="h-4 w-4 text-[#155DFC] dark:text-[#16D5F3]" />
                    <Badge tone={c.supported ? 'emerald' : 'neutral'}>
                      {tConn(c.status)}
                    </Badge>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-[#081A44] dark:text-white">{c.name}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {c.supported
                      ? isFr
                        ? 'Connecteur opérationnel et validé localement.'
                        : 'Operational and validated in this environment.'
                      : isFr
                        ? 'Non pris en charge sans agent cloud externe configuré — aucune connexion simulée.'
                        : 'Explicitly unsupported without an authorized external exporter — never fabricated.'}
                  </p>
                </div>
                {c.supported ? (
                  <Button
                    variant="outline"
                    size="xs"
                    className="mt-4 w-full"
                    onClick={() => setTab(c.id === 'webhook' ? 'webhook' : 'upload')}
                  >
                    {isFr ? 'Configurer' : 'Configure'}
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      {/* Tab 4: Classification Rules */}
      {tab === 'rules' ? (
        <Card>
          <CardHeader><CardTitle>{t('rulesTab')}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAddRule} className="grid gap-3 sm:grid-cols-4">
              <Input
                label={isFr ? 'Nom de la règle' : 'Rule Name'}
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                placeholder="Custom Voucher Endpoint"
              />
              <Input
                label={isFr ? 'Motif Regex / Chemin' : 'Path Pattern (regex)'}
                value={rulePath}
                onChange={(e) => setRulePath(e.target.value)}
                placeholder="/voucher|/coupon"
              />
              <Select
                label={isFr ? 'Catégorie' : 'Category'}
                value={ruleCategory}
                onChange={(e) => setRuleCategory(e.target.value)}
              >
                {OPERATION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{tCat(cat)}</option>
                ))}
              </Select>
              <div className="flex items-end">
                <Button type="submit" variant="primary" className="w-full">
                  {isFr ? 'Ajouter' : 'Add Rule'}
                </Button>
              </div>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-[#1D315C]">
                    <th className="py-2">Priority</th>
                    <th className="py-2">Name</th>
                    <th className="py-2">Pattern</th>
                    <th className="py-2">Category</th>
                    <th className="py-2 text-right">Active</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1D315C]">
                  {(data?.classificationRules || []).map((r) => (
                    <tr key={r.id}>
                      <td className="py-2 font-mono">{r.priority}</td>
                      <td className="py-2 font-medium">{r.name}</td>
                      <td className="py-2 font-mono text-[11px]">{r.pathPattern}</td>
                      <td className="py-2">
                        <Badge tone="blue">{tCat(r.category as Parameters<typeof tCat>[0])}</Badge>
                      </td>
                      <td className="py-2 text-right">
                        <Badge tone={r.isActive ? 'emerald' : 'neutral'}>{r.isActive ? 'Active' : 'Paused'}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Tab 5: Ingestion Jobs */}
      {tab === 'jobs' ? (
        <Card>
          <CardHeader><CardTitle>{t('jobsTab')}</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            {(data?.ingestionJobs || []).length === 0 ? (
              <EmptyState title={isFr ? 'Aucun import effectué' : 'No ingestion jobs yet'} description="—" />
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-[#1D315C]">
                    <th className="py-2">Date</th>
                    <th className="py-2">Source</th>
                    <th className="py-2">{isFr ? 'Statut' : 'Status'}</th>
                    <th className="py-2 text-right">{isFr ? 'Acceptées' : 'Accepted'}</th>
                    <th className="py-2 text-right">{isFr ? 'Doublons' : 'Duplicates'}</th>
                    <th className="py-2 text-right">{isFr ? 'Rejetées' : 'Rejected'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1D315C]">
                  {(data?.ingestionJobs || []).map((j) => (
                    <tr key={j.id}>
                      <td className="py-2 font-mono text-[11px]">{formatDateTime(j.createdAt, locale)}</td>
                      <td className="py-2">{j.filename || j.sourceType}</td>
                      <td className="py-2">
                        <Badge tone={j.status === 'completed' ? 'emerald' : 'amber'}>
                          {isFr && j.status === 'completed' ? 'Terminé' : j.status}
                        </Badge>
                      </td>
                      <td className="py-2 text-right font-semibold">{j.acceptedRows}</td>
                      <td className="py-2 text-right">{j.duplicateRows}</td>
                      <td className="py-2 text-right">{j.rejectedRows}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function EventsExplorerInner() {
  const { data, loading } = useWorkspace();
  const params = useSearchParams();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const t = useTranslations('modules.events');
  const tCat = useTranslations('common.categories');

  const [query, setQuery] = useState(() => params.get('q') || '');
  const [catFilter, setCatFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const filtered = useMemo(() => {
    return (data?.eventsSample || []).filter((e) => {
      if (catFilter !== 'all' && e.operationCategory !== catFilter) return false;
      if (statusFilter === 'error' && e.httpStatus < 400) return false;
      if (statusFilter === 'auth' && e.httpStatus !== 401 && e.httpStatus !== 403) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const text = `${e.endpointTemplate} ${e.httpMethod} ${e.sellerName || ''} ${e.consumerName || ''} ${e.id}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [data?.eventsSample, catFilter, statusFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'api-events-export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !data) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">{t('title')}</h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('subtitle')}</p>
        </div>
        <Button variant="outline" size="sm" onClick={exportJson}>
          <Download className="h-3.5 w-3.5" />
          {isFr ? 'Exporter JSON' : 'Export JSON'}
        </Button>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-3">
          <SearchInput
            value={query}
            onChange={(v) => {
              setQuery(v);
              setPage(1);
            }}
            placeholder={t('searchPlaceholder')}
          />
          <Select
            aria-label={isFr ? 'Filtrer par catégorie' : 'Filter by category'}
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">{isFr ? 'Toutes les catégories' : 'All Categories'}</option>
            {OPERATION_CATEGORIES.map((c) => (
              <option key={c} value={c}>{tCat(c)}</option>
            ))}
          </Select>
          <Select
            aria-label={isFr ? 'Filtrer par statut HTTP' : 'Filter by HTTP status'}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">{isFr ? 'Tous les statuts HTTP' : 'All HTTP Statuses'}</option>
            <option value="error">{isFr ? 'Erreurs uniquement (4xx/5xx)' : 'Errors Only (4xx/5xx)'}</option>
            <option value="auth">{isFr ? 'Authentification (401/403)' : 'Auth Failures (401/403)'}</option>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {rows.length === 0 ? (
            <div className="p-6"><EmptyState title={isFr ? 'Aucun événement' : 'No matching events'} description="—" /></div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-[#1D315C] dark:bg-[#08142E]">
                  <th className="px-4 py-3 font-medium">{isFr ? 'Horodatage' : 'Timestamp'}</th>
                  <th className="px-3 py-3 font-medium">{isFr ? 'Méthode & Endpoint' : 'Method & Endpoint'}</th>
                  <th className="px-3 py-3 font-medium">{isFr ? 'Catégorie' : 'Category'}</th>
                  <th className="px-3 py-3 font-medium">{isFr ? 'Vendeur' : 'Seller'}</th>
                  <th className="px-3 py-3 font-medium">{isFr ? 'Consommateur' : 'API Consumer'}</th>
                  <th className="px-3 py-3 font-medium">{isFr ? 'Statut' : 'Status'}</th>
                  <th className="px-4 py-3 text-right font-medium">{isFr ? 'Durée' : 'Duration'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1D315C]">
                {rows.map((ev) => (
                  <tr key={ev.id} className="hover:bg-blue-50/30 dark:hover:bg-[#102044]/40">
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">{formatDateTime(ev.occurredAt, locale)}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px]">
                      <span className="mr-1.5 rounded bg-slate-100 px-1.5 py-0.5 font-bold text-[#155DFC] dark:bg-[#102044] dark:text-[#16D5F3]">
                        {ev.httpMethod}
                      </span>
                      {ev.endpointTemplate}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge tone={ev.operationCategory === 'unknown' ? 'neutral' : 'blue'}>
                        {tCat(ev.operationCategory as Parameters<typeof tCat>[0])}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5">{ev.sellerName || ev.sellerId || '—'}</td>
                    <td className="px-3 py-2.5 text-slate-500">{ev.consumerName || ev.apiConsumerId || '—'}</td>
                    <td className="px-3 py-2.5">
                      <Badge tone={ev.httpStatus >= 500 ? 'rose' : ev.httpStatus >= 400 ? 'amber' : 'emerald'}>
                        {ev.httpStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">{ev.responseDurationMs} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />
    </div>
  );
}

export function EventsExplorerView() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <EventsExplorerInner />
    </Suspense>
  );
}
