'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Download, Bookmark, ArrowUpDown, ChevronRight } from 'lucide-react';
import { useWorkspace } from './WorkspaceProvider';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, sellerStatusTone } from '@/components/ui/Badge';
import { SearchInput, Select } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Controls';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';
import { formatDateTime } from '@/lib/utils';
import { formatNum, formatPct, localizeBusinessCategory } from '@/lib/i18n-helpers';

const PAGE_SIZE = 10;

export function SellersView() {
  const { data, loading, basePath } = useWorkspace();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const t = useTranslations('modules.sellers');
  const tStatuses = useTranslations('common.sellerStatuses');
  const tActions = useTranslations('common.actions');

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'requests' | 'name' | 'quotaUsagePct' | 'openAlerts'>('requests');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [customPresets, setCustomPresets] = useState<Array<{ name: string; status: string; query: string }>>([]);

  const defaultPresets = useMemo(
    () => [
      { name: isFr ? 'Anomalies détectées' : 'Anomalies Only', status: 'anomaly_detected', query: '' },
      { name: isFr ? 'Proches du quota' : 'Approaching Quota', status: 'approaching_quota', query: '' },
      { name: isFr ? 'Activité inconnue' : 'Unknown Telemetry', status: 'unknown_activity', query: '' },
    ],
    [isFr]
  );

  const savedPresets = [...customPresets, ...defaultPresets];

  const categories = useMemo(() => {
    const set = new Set((data?.sellers || []).map((s) => s.businessCategory));
    return Array.from(set).sort();
  }, [data?.sellers]);

  const filtered = useMemo(() => {
    const list = (data?.sellers || []).filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && s.businessCategory !== categoryFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const frCat = localizeBusinessCategory(s.businessCategory, 'fr');
        const hay = `${s.name} ${s.externalSellerId} ${s.businessCategory} ${frCat} ${s.region}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const mul = sortAsc ? 1 : -1;
      if (sortBy === 'name') return a.name.localeCompare(b.name) * mul;
      return ((a[sortBy] as number) - (b[sortBy] as number)) * mul;
    });

    return list;
  }, [data?.sellers, statusFilter, categoryFilter, query, sortBy, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortAsc((p) => !p);
    else {
      setSortBy(col);
      setSortAsc(false);
    }
  };

  const exportCsv = () => {
    const header = 'sellerId,name,category,status,apiVersion,requests,successRate,quotaUsagePct,openAlerts,healthScore';
    const rows = filtered.map(
      (s) =>
        `${s.externalSellerId},"${s.name.replace(/"/g, '""')}","${s.businessCategory}",${s.status},${s.apiVersion},${s.requests},${s.successRate},${s.quotaUsagePct},${s.openAlerts},${s.health.healthScore ?? 'insufficient_data'}`
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sellers-directory.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !data) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#081A44] dark:text-[#F8FAFF]">{t('title')}</h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (statusFilter === 'all' && !query.trim()) return;
              const statusLabel =
                statusFilter !== 'all'
                  ? tStatuses(statusFilter as Parameters<typeof tStatuses>[0])
                  : isFr
                    ? 'Recherche'
                    : 'Query';
              const name = query.trim() ? `${statusLabel} · ${query.trim()}` : statusLabel;
              setCustomPresets((prev) => [{ name, status: statusFilter, query }, ...prev.slice(0, 3)]);
            }}
          >
            <Bookmark className="h-3.5 w-3.5" />
            {t('saveFilter')}
          </Button>
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" />
            {tActions('exportCsv')}
          </Button>
        </div>
      </div>

      {/* Saved Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setStatusFilter('all');
            setCategoryFilter('all');
            setQuery('');
            setPage(1);
          }}
          className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:border-[#155DFC] dark:border-[#1D315C] dark:bg-[#0B1733] dark:text-slate-300 cursor-pointer"
        >
          {t('allStatuses')} ({formatNum(data?.sellers.length || 0, locale)})
        </button>
        {savedPresets.map((p, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setStatusFilter(p.status);
              setQuery(p.query);
              setPage(1);
            }}
            className="rounded-full border border-blue-200 bg-blue-50/70 px-3 py-1 text-xs font-medium text-[#155DFC] hover:bg-blue-100 dark:border-blue-900 dark:bg-[#102044] dark:text-[#16D5F3] cursor-pointer"
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* Search & Filters */}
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
            aria-label={isFr ? 'Filtrer par statut vendeur' : 'Filter by seller status'}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">{t('allStatuses')}</option>
            {[
              'active',
              'anomaly_detected',
              'approaching_quota',
              'credentials_issued',
              'inactive',
              'no_api_access',
              'suspended',
              'unknown_activity',
            ].map((st) => (
              <option key={st} value={st}>
                {tStatuses(st as Parameters<typeof tStatuses>[0])}
              </option>
            ))}
          </Select>
          <Select
            aria-label={isFr ? "Filtrer par secteur d'activité" : 'Filter by business type'}
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">{t('allCategories')}</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {localizeBusinessCategory(cat, locale)}
              </option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {/* Sellers Directory Table */}
      <Card>
        <CardContent className="p-0">
          {visible.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title={isFr ? 'Aucun vendeur trouvé' : 'No sellers match your filters'}
                description={isFr ? 'Modifiez votre recherche ou réinitialisez les filtres.' : 'Adjust your search or status filter.'}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-[#1D315C] dark:bg-[#08142E] dark:text-slate-400">
                    <th className="px-4 py-3 font-medium">
                      <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 cursor-pointer">
                        {t('columns.seller')}
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-3 py-3 font-medium">{t('columns.status')}</th>
                    <th className="px-3 py-3 font-medium hidden md:table-cell">{t('columns.integrations')}</th>
                    <th className="px-3 py-3 font-medium hidden lg:table-cell">{t('columns.version')}</th>
                    <th className="px-3 py-3 text-right font-medium">
                      <button type="button" onClick={() => toggleSort('requests')} className="inline-flex items-center gap-1 cursor-pointer">
                        {t('columns.requests')}
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-3 py-3 text-right font-medium hidden sm:table-cell">{t('columns.successRate')}</th>
                    <th className="px-3 py-3 text-right font-medium">
                      <button type="button" onClick={() => toggleSort('quotaUsagePct')} className="inline-flex items-center gap-1 cursor-pointer">
                        {t('columns.quotaUsage')}
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-3 py-3 text-right font-medium">{t('columns.health')}</th>
                    <th className="px-3 py-3 text-right font-medium hidden xl:table-cell">{t('columns.lastActivity')}</th>
                    <th className="px-4 py-3 text-right font-medium"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1D315C]">
                  {visible.map((seller) => {
                    const quotaBarTone =
                      seller.quotaUsagePct >= 85
                        ? 'bg-rose-500'
                        : seller.quotaUsagePct >= 60
                          ? 'bg-amber-500'
                          : 'bg-[#155DFC] dark:bg-[#16D5F3]';
                    return (
                      <tr
                        key={seller.id}
                        className="transition-colors hover:bg-blue-50/40 dark:hover:bg-[#102044]/60"
                      >
                        <td className="px-4 py-3">
                          <Link
                            href={`${basePath}/sellers/${encodeURIComponent(seller.id)}`}
                            className="font-semibold text-[#081A44] hover:text-[#155DFC] dark:text-white dark:hover:text-[#16D5F3]"
                          >
                            {seller.name}
                          </Link>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-mono text-slate-400">{seller.externalSellerId}</span>
                            {' · '}
                            {localizeBusinessCategory(seller.businessCategory, locale)} ({seller.region})
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <Badge tone={sellerStatusTone(seller.status)} dot>
                            {tStatuses(seller.status as Parameters<typeof tStatuses>[0])}
                          </Badge>
                        </td>
                        <td className="px-3 py-3 hidden md:table-cell text-slate-600 dark:text-slate-300">
                          {formatNum(seller.integrationsCount, locale)}
                        </td>
                        <td className="px-3 py-3 hidden lg:table-cell font-mono text-slate-500">
                          {seller.apiVersion}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-[#081A44] dark:text-white">
                          {formatNum(seller.requests, locale)}
                        </td>
                        <td className="px-3 py-3 text-right hidden sm:table-cell">
                          {seller.requests > 0 ? formatPct(seller.successRate, locale) : '—'}
                        </td>
                        <td className="px-3 py-3 text-right">
                          {seller.dailyQuota > 0 ? (
                            <div className="inline-flex flex-col items-end gap-1">
                              <span
                                className={
                                  seller.quotaUsagePct >= 80
                                    ? 'font-semibold text-amber-600 dark:text-amber-400'
                                    : 'text-slate-600 dark:text-slate-300'
                                }
                              >
                                {formatPct(seller.quotaUsagePct, locale, 0)}
                              </span>
                              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100 dark:bg-[#102044]">
                                <div
                                  className={`h-full rounded-full ${quotaBarTone}`}
                                  style={{ width: `${Math.min(100, Math.max(4, seller.quotaUsagePct))}%` }}
                                />
                              </div>
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-3 py-3 text-right">
                          {seller.health.healthScore !== null ? (
                            <Badge
                              tone={
                                seller.health.healthScore >= 82
                                  ? 'emerald'
                                  : seller.health.healthScore >= 60
                                    ? 'amber'
                                    : 'rose'
                              }
                            >
                              {seller.health.healthScore}/100
                            </Badge>
                          ) : (
                            <Badge tone="neutral">{isFr ? 'Insuffisant' : 'Insufficient'}</Badge>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right hidden xl:table-cell text-slate-500">
                          {seller.lastActivityAt ? formatDateTime(seller.lastActivityAt, locale) : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`${basePath}/sellers/${encodeURIComponent(seller.id)}`}
                            aria-label={isFr ? 'Voir la fiche' : 'View profile'}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#155DFC] dark:text-slate-400 dark:hover:bg-[#102044] dark:hover:text-[#16D5F3]"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  );
}
