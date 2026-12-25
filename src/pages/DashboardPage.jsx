import React, { useMemo, useState } from 'react';
import {
  Store,
  CalendarCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Search,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Info
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatINR, formatShortDate, formatDateTime } from '../utils/formatters.js';

export default function DashboardPage({
  data,
  selectedBdmCode,
  savedVisits,
  plannedCodes,
  onTogglePlan,
  onOpenOutlet,
  onStartVisit,
  onGoToOutlets,
  onGoToHistory
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [territoryFilter, setTerritoryFilter] = useState('all');

  const scopedOutlets = useMemo(() => {
    if (selectedBdmCode === 'ALL') return data.outlets;
    return data.outlets.filter((o) => o.assignedBdmCode === selectedBdmCode);
  }, [data.outlets, selectedBdmCode]);

  const scopedSavedVisits = useMemo(() => {
    if (selectedBdmCode === 'ALL') return savedVisits;
    return savedVisits.filter((v) => v.bdmCode === selectedBdmCode);
  }, [savedVisits, selectedBdmCode]);

  const scopedPlannedOutlets = useMemo(
    () => scopedOutlets.filter((o) => plannedCodes.includes(o.outletCode)),
    [scopedOutlets, plannedCodes]
  );

  const completedTodayCodes = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return new Set(
      scopedSavedVisits
        .filter((v) => (v.completedAt || v.startTime || '').slice(0, 10) === today)
        .map((v) => v.outletCode)
    );
  }, [scopedSavedVisits]);

  const activeCount = scopedOutlets.filter((o) => o.billing.isBillingActive).length;
  const followUpOutlets = useMemo(
    () =>
      scopedOutlets
        .filter((o) => o.billing.needsFollowUp)
        .sort((a, b) => b.billing.totalValue - a.billing.totalValue),
    [scopedOutlets]
  );
  const completedPlanned = scopedPlannedOutlets.filter((o) =>
    completedTodayCodes.has(o.outletCode)
  ).length;
  const pendingPlanned = Math.max(0, scopedPlannedOutlets.length - completedPlanned);

  const territories = useMemo(
    () => [...new Set(scopedOutlets.map((o) => o.town))].sort(),
    [scopedOutlets]
  );

  const filteredOutlets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedOutlets
      .filter((o) => {
        if (statusFilter !== 'all' && o.billing.billingStatus !== statusFilter) return false;
        if (territoryFilter !== 'all' && o.town !== territoryFilter) return false;
        if (q) {
          return (
            o.outletName.toLowerCase().includes(q) ||
            o.outletCode.toLowerCase().includes(q) ||
            o.town.toLowerCase().includes(q) ||
            o.ownerName.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (a.billing.needsFollowUp !== b.billing.needsFollowUp) {
          return a.billing.needsFollowUp ? -1 : 1;
        }
        return b.billing.totalValue - a.billing.totalValue;
      });
  }, [scopedOutlets, search, statusFilter, territoryFilter]);

  const activeBdm = selectedBdmCode !== 'ALL' ? data.bdmByCode.get(selectedBdmCode) : null;

  // Recent imported visits scoped to BDM
  const recentImported = useMemo(() => {
    const list =
      selectedBdmCode === 'ALL'
        ? data.importedVisits
        : data.importedVisits.filter((v) => {
            const o = data.outletByCode.get(v.outletCode);
            return o?.assignedBdmCode === selectedBdmCode;
          });
    return [...list]
      .sort((a, b) => (b.visitDate || '').localeCompare(a.visitDate || ''))
      .slice(0, 5);
  }, [data.importedVisits, data.outletByCode, selectedBdmCode]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">
            {activeBdm ? `${activeBdm.name} — ${activeBdm.territory}` : 'BDM Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Billing period: Feb 2026 – Jul 2026 · Derived from supplied CSV records
          </p>
        </div>
        <button
          onClick={onGoToOutlets}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Browse All Outlets
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Honest Data Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-brand-100 bg-brand-50/70 px-4 py-3 text-xs text-slate-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        <div>
          <strong className="text-navy-900">Imported data vs. app-created plan:</strong> The
          supplied CSVs do not include a daily visit schedule. Use the bookmark icon on any outlet
          to build <strong>Today’s Visit Plan</strong> (saved in LocalStorage). Historical visits
          from <code className="rounded bg-white px-1 py-0.5 font-mono text-[11px]">visit-log.csv</code>{' '}
          are kept strictly read-only.
        </div>
      </div>

      {/* KPI Grid (6 clean cards) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {[
          {
            label: 'Assigned Outlets',
            value: scopedOutlets.length,
            sub: selectedBdmCode === 'ALL' ? 'Across 12 territories' : `${activeBdm?.territory} territory`,
            icon: Store,
            tone: 'text-navy-900 bg-slate-100'
          },
          {
            label: "Today's Planned Visits",
            value: scopedPlannedOutlets.length,
            sub: 'App-created plan (LocalStorage)',
            icon: CalendarCheck,
            tone: 'text-brand-700 bg-brand-50'
          },
          {
            label: 'Completed Visits',
            value: scopedSavedVisits.length,
            sub: `${completedPlanned} planned done today`,
            icon: CheckCircle2,
            tone: 'text-emerald-700 bg-emerald-50'
          },
          {
            label: 'Pending Planned',
            value: pendingPlanned,
            sub: scopedPlannedOutlets.length === 0 ? 'Add outlets to plan below' : 'Remaining in today’s plan',
            icon: Clock,
            tone: 'text-amber-700 bg-amber-50'
          },
          {
            label: 'Active Outlets (Billing)',
            value: activeCount,
            sub: 'Billed in latest month (Jul 26)',
            icon: Store,
            tone: 'text-emerald-700 bg-emerald-50'
          },
          {
            label: 'Needs Follow-Up',
            value: followUpOutlets.length,
            sub: 'Declining, missed Jul, or dormant',
            icon: AlertCircle,
            tone: 'text-rose-700 bg-rose-50'
          }
        ].map(({ label, value, sub, icon: Icon, tone }) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="text-xs font-medium text-slate-500">{label}</div>
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums text-navy-900">{value}</div>
            <div className="mt-0.5 text-xs text-slate-500">{sub}</div>
          </div>
        ))}
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Search & Outlets Requiring Follow-Up */}
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-navy-900">Decide Your Next Visit</h2>
              <p className="text-xs text-slate-500">
                Prioritizes declining, missed-July, and dormant counters by 6-month billing value.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500">
              {filteredOutlets.length} matching
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="relative sm:col-span-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search outlet or town…"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-brand-600 focus:bg-white focus:outline-none"
            >
              <option value="all">All billing statuses</option>
              <option value="dormant">No Recent Billing (3+ mo)</option>
              <option value="missed_latest">Missed Jul 2026</option>
              <option value="declining">Declining</option>
              <option value="active">Active</option>
              <option value="no_billing">No Billing (6m)</option>
            </select>
            <select
              aria-label="Filter by territory"
              value={territoryFilter}
              onChange={(e) => setTerritoryFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-brand-600 focus:bg-white focus:outline-none"
            >
              <option value="all">All towns ({territories.length})</option>
              {territories.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredOutlets.slice(0, 8).map((o) => {
              const planned = plannedCodes.includes(o.outletCode);
              return (
                <div
                  key={o.outletCode}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <button
                    onClick={() => onOpenOutlet(o.outletCode)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900 hover:text-brand-700">
                        {o.outletName}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">{o.outletCode}</span>
                      <StatusBadge status={o.billing.billingStatus} />
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                      <span>{o.town}</span>
                      <span>{o.outletType}</span>
                      <span className="tabular-nums font-medium text-slate-700">
                        6m: {formatINR(o.billing.totalValue, { compact: true })}
                      </span>
                      <span>
                        Last log:{' '}
                        {o.lastImportedVisit ? formatShortDate(o.lastImportedVisit.visitDate) : 'None'}
                      </span>
                    </div>
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onTogglePlan(o.outletCode)}
                      title={planned ? "Remove from today's plan" : "Add to today's plan"}
                      className={`rounded-lg border p-2 transition ${
                        planned
                          ? 'border-brand-200 bg-brand-50 text-brand-700'
                          : 'border-slate-200 bg-white text-slate-500 hover:text-brand-700'
                      }`}
                    >
                      {planned ? (
                        <BookmarkCheck className="h-4 w-4" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartVisit(o.outletCode)}
                      className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                    >
                      Start Visit
                    </button>
                  </div>
                </div>
              );
            })}
            {filteredOutlets.length === 0 && (
              <div className="py-8 text-center text-sm text-slate-500">
                No outlets match your current filters.
              </div>
            )}
          </div>
        </section>

        {/* Right: Today's App-Created Plan + Recent Activity */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-navy-900">Today’s Plan</h2>
              <span className="rounded bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                App-Created
              </span>
            </div>
            {scopedPlannedOutlets.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
                No visits planned yet. Tap the bookmark icon beside any outlet to create today’s
                visit plan.
              </p>
            ) : (
              <ul className="space-y-2">
                {scopedPlannedOutlets.map((o) => {
                  const done = completedTodayCodes.has(o.outletCode);
                  return (
                    <li
                      key={o.outletCode}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    >
                      <button
                        onClick={() => onOpenOutlet(o.outletCode)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate font-semibold text-slate-900">{o.outletName}</div>
                        <div className="text-slate-500">{o.town}</div>
                      </button>
                      {done ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Done
                        </span>
                      ) : (
                        <button
                          onClick={() => onStartVisit(o.outletCode)}
                          className="font-semibold text-brand-600 hover:underline"
                        >
                          Visit
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-navy-900">Recent Visit Activity</h2>
              <button
                onClick={onGoToHistory}
                className="text-xs font-medium text-brand-600 hover:underline"
              >
                View all
              </button>
            </div>
            {scopedSavedVisits.length > 0 && (
              <div className="mb-3 space-y-2">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-brand-700">
                  Saved in App (LocalStorage)
                </div>
                {scopedSavedVisits.slice(0, 3).map((v) => (
                  <div
                    key={v.visitId}
                    className="rounded-lg border border-brand-100 bg-brand-50/50 px-3 py-2 text-xs"
                  >
                    <div className="font-semibold text-slate-900">{v.outletName}</div>
                    <div className="text-slate-600">
                      {formatDateTime(v.completedAt || v.startTime)} · {v.outcome?.orderStatus || 'Recorded'}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Imported Log (Read-only CSV)
              </div>
              {recentImported.map((v) => (
                <button
                  key={v.visitId}
                  onClick={() => onOpenOutlet(v.outletCode)}
                  className="block w-full rounded-lg border border-slate-100 px-3 py-2 text-left text-xs hover:bg-slate-50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-slate-800">
                      {v.outletNameRaw || data.outletByCode.get(v.outletCode)?.outletName || v.outletCode}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-slate-400">
                      {formatShortDate(v.visitDate)}
                    </span>
                  </div>
                  <div className="text-slate-500">
                    {v.purpose} · {v.bdmName}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
