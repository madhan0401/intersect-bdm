import React, { useEffect, useMemo, useState } from 'react';
import { Search, ArrowUpDown, Bookmark, BookmarkCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatINR, formatShortDate } from '../utils/formatters.js';

const PAGE_SIZE = 40;

export default function OutletListPage({
  data,
  selectedBdmCode,
  plannedCodes,
  onTogglePlan,
  onOpenOutlet
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [bdmFilter, setBdmFilter] = useState(selectedBdmCode || 'ALL');
  const [sortBy, setSortBy] = useState('billing_desc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setBdmFilter(selectedBdmCode || 'ALL');
    setPage(1);
  }, [selectedBdmCode]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data.outlets.filter((o) => {
      if (bdmFilter !== 'ALL' && o.assignedBdmCode !== bdmFilter) return false;
      if (statusFilter === 'active_group' && !o.billing.isBillingActive) return false;
      if (statusFilter === 'inactive_group' && o.billing.isBillingActive) return false;
      if (
        !['all', 'active_group', 'inactive_group'].includes(statusFilter) &&
        o.billing.billingStatus !== statusFilter
      ) {
        return false;
      }
      if (q) {
        return (
          o.outletName.toLowerCase().includes(q) ||
          o.outletCode.toLowerCase().includes(q) ||
          o.town.toLowerCase().includes(q) ||
          o.ownerName.toLowerCase().includes(q)
        );
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'billing_desc') return b.billing.totalValue - a.billing.totalValue;
      if (sortBy === 'billing_asc') return a.billing.totalValue - b.billing.totalValue;
      if (sortBy === 'latest_desc') return b.billing.latestValue - a.billing.latestValue;
      if (sortBy === 'name_asc') return a.outletName.localeCompare(b.outletName);
      if (sortBy === 'last_visit_desc') {
        return (b.lastImportedVisit?.visitDate || '').localeCompare(a.lastImportedVisit?.visitDate || '');
      }
      return 0;
    });
    return list;
  }, [data.outlets, search, statusFilter, bdmFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const resetPage = (fn) => (val) => {
    fn(val);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">Outlets Directory</h1>
        <p className="mt-1 text-sm text-slate-600">
          {data.outlets.length} retail records from{' '}
          <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs ring-1 ring-slate-200">outlets.csv</code>{' '}
          · Showing <strong className="text-navy-900">{filtered.length}</strong> matching outlets
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card md:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => resetPage(setSearch)(e.target.value)}
            placeholder="Search name, code, or town…"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </div>

        <select
          aria-label="Filter by active/inactive status"
          value={statusFilter}
          onChange={(e) => resetPage(setStatusFilter)(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-brand-600 focus:bg-white focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="active_group">Billing Active (Active + Declining)</option>
          <option value="inactive_group">No Latest Billing</option>
          <option value="dormant">No Recent Billing (3+ mo)</option>
          <option value="missed_latest">Missed Jul 2026</option>
          <option value="declining">Declining</option>
          <option value="no_billing">No Billing (6m)</option>
        </select>

        <select
          aria-label="Filter by BDM"
          value={bdmFilter}
          onChange={(e) => resetPage(setBdmFilter)(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-brand-600 focus:bg-white focus:outline-none"
        >
          <option value="ALL">All BDMs (12)</option>
          {data.bdms.map((b) => (
            <option key={b.bdmCode} value={b.bdmCode}>
              {b.name} — {b.territory}
            </option>
          ))}
        </select>

        <div className="relative">
          <ArrowUpDown className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <select
            aria-label="Sort outlets"
            value={sortBy}
            onChange={(e) => resetPage(setSortBy)(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-brand-600 focus:bg-white focus:outline-none"
          >
            <option value="billing_desc">Sort: 6m Billing (High → Low)</option>
            <option value="latest_desc">Sort: Jul 26 Billing (High → Low)</option>
            <option value="billing_asc">Sort: 6m Billing (Low → High)</option>
            <option value="last_visit_desc">Sort: Latest Visit Date</option>
            <option value="name_asc">Sort: Name (A → Z)</option>
          </select>
        </div>
      </div>

      {/* Table (Desktop) & Card List (Mobile) */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Outlet</th>
                <th className="px-3 py-3">Location</th>
                <th className="px-3 py-3">Type</th>
                <th className="px-3 py-3">Assigned BDM</th>
                <th className="px-3 py-3">Billing Status</th>
                <th className="px-3 py-3 text-right">6m Billing</th>
                <th className="px-3 py-3 text-right">Jul 26</th>
                <th className="px-3 py-3">Last Visit</th>
                <th className="px-4 py-3 text-right">Plan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageItems.map((o) => {
                const planned = plannedCodes.includes(o.outletCode);
                return (
                  <tr
                    key={o.outletCode}
                    onClick={() => onOpenOutlet(o.outletCode)}
                    className="cursor-pointer transition hover:bg-slate-50"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{o.outletName}</div>
                      <div className="font-mono text-[11px] text-slate-400">{o.outletCode}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600">{o.town}</td>
                    <td className="px-3 py-3 text-slate-600">{o.outletType}</td>
                    <td className="px-3 py-3 text-slate-600">{o.assignedBdmName}</td>
                    <td className="px-3 py-3">
                      <StatusBadge status={o.billing.billingStatus} />
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                      {formatINR(o.billing.totalValue, { compact: true })}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-600">
                      {formatINR(o.billing.latestValue, { compact: true })}
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-500">
                      {o.lastImportedVisit ? formatShortDate(o.lastImportedVisit.visitDate) : '—'}
                    </td>
                    <td
                      className="px-4 py-3 text-right"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTogglePlan(o.outletCode);
                      }}
                    >
                      <button
                        type="button"
                        className={`rounded-lg border p-1.5 ${
                          planned
                            ? 'border-brand-200 bg-brand-50 text-brand-700'
                            : 'border-slate-200 text-slate-400 hover:text-brand-600'
                        }`}
                        title={planned ? "Remove from today's plan" : "Add to today's plan"}
                      >
                        {planned ? (
                          <BookmarkCheck className="h-4 w-4" />
                        ) : (
                          <Bookmark className="h-4 w-4" />
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="divide-y divide-slate-100 md:hidden">
          {pageItems.map((o) => {
            const planned = plannedCodes.includes(o.outletCode);
            return (
              <div key={o.outletCode} className="flex items-start justify-between gap-2 p-4">
                <button
                  onClick={() => onOpenOutlet(o.outletCode)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="font-semibold text-slate-900">{o.outletName}</div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {o.outletCode} · {o.town} · {o.outletType}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <StatusBadge status={o.billing.billingStatus} />
                    <span className="font-mono text-xs font-semibold text-slate-800">
                      6m: {formatINR(o.billing.totalValue, { compact: true })}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePlan(o.outletCode)}
                  className={`rounded-lg border p-2 ${
                    planned
                      ? 'border-brand-200 bg-brand-50 text-brand-700'
                      : 'border-slate-200 text-slate-400'
                  }`}
                >
                  {planned ? (
                    <BookmarkCheck className="h-4 w-4" />
                  ) : (
                    <Bookmark className="h-4 w-4" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {pageItems.length === 0 && (
          <div className="p-10 text-center text-sm text-slate-500">
            No outlets match your search criteria.
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <span>
            Page <strong>{safePage}</strong> of <strong>{totalPages}</strong> ({filtered.length}{' '}
            outlets)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
