import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell
} from 'recharts';
import {
  ArrowLeft,
  PlayCircle,
  MapPin,
  Phone,
  AlertTriangle,
  Lightbulb,
  Bookmark,
  BookmarkCheck,
  TrendingUp,
  TrendingDown,
  Minus
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatINR, formatShortDate, formatDateTime } from '../utils/formatters.js';

export default function OutletDetailsPage({
  outlet,
  data,
  savedVisits,
  isPlanned,
  onTogglePlan,
  onBack,
  onStartVisit,
  onOpenOutlet
}) {
  const [chartMetric, setChartMetric] = useState('value'); // 'value' | 'units'

  const importedHistory = useMemo(
    () => (outlet ? data.visitsByOutlet.get(outlet.outletCode) || [] : []),
    [data.visitsByOutlet, outlet]
  );

  const appVisits = useMemo(
    () => (outlet ? savedVisits.filter((v) => v.outletCode === outlet.outletCode) : []),
    [savedVisits, outlet]
  );

  if (!outlet) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-sm text-slate-600">Outlet not found.</p>
        <button onClick={onBack} className="mt-4 text-sm font-medium text-brand-600 hover:underline">
          Back to Outlets
        </button>
      </div>
    );
  }

  const { billing } = outlet;
  const MomIcon =
    billing.momPct == null || billing.momPct === 0
      ? Minus
      : billing.momPct > 0
      ? TrendingUp
      : TrendingDown;

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Outlets
        </button>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onTogglePlan(outlet.outletCode)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition sm:text-sm ${
              isPlanned
                ? 'border-brand-200 bg-brand-50 text-brand-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isPlanned ? (
              <>
                <BookmarkCheck className="h-4 w-4" /> Planned Today
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4" /> Add to Plan
              </>
            )}
          </button>
          <button
            onClick={() => onStartVisit(outlet.outletCode)}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-600 sm:text-sm"
          >
            <PlayCircle className="h-4 w-4" />
            START VISIT
          </button>
        </div>
      </div>

      {/* Outlet Header Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                {outlet.outletCode}
              </span>
              <StatusBadge status={billing.billingStatus} />
              {outlet.statusMismatch && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                  Master CSV says “{outlet.masterStatus}” but billed in Jul 26
                </span>
              )}
            </div>
            <h1 className="mt-2 text-2xl font-bold text-navy-900">{outlet.outletName}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {outlet.outletType} · Owner: <strong className="text-slate-800">{outlet.ownerName}</strong>
            </p>
          </div>
          {outlet.phone && (
            <a
              href={`tel:${outlet.phone}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <Phone className="h-4 w-4 text-slate-500" />
              {outlet.phone}
            </a>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="text-xs font-medium text-slate-500">Location &amp; Address</div>
            <div className="mt-1 font-medium text-slate-900">{outlet.town}</div>
            <div className="text-xs text-slate-400">{outlet.addressNote}</div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Assigned BDM (Derived)</div>
            <div className="mt-1 font-medium text-slate-900">{outlet.assignedBdmName}</div>
            <div className="text-xs text-slate-500">
              {outlet.assignedBdmCode || '—'} · Matched via town → territory
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Credit Terms / Onboarded</div>
            <div className="mt-1 font-medium text-slate-900">{outlet.creditLabel}</div>
            <div className="text-xs text-slate-500">
              Onboarded: {outlet.onboardedDate ? formatShortDate(outlet.onboardedDate) : outlet.onboardedRaw || '—'}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Reference GPS Pin</div>
            {outlet.hasGps ? (
              <div className="mt-1 flex items-center gap-1 font-mono text-xs text-slate-800">
                <MapPin className="h-3.5 w-3.5 text-brand-600" />
                {outlet.lat.toFixed(5)}, {outlet.lon.toFixed(5)}
              </div>
            ) : (
              <div className="mt-1 text-xs font-medium text-amber-700">
                Missing in outlets.csv
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Shared-wall / Duplicate data warning */}
      {(outlet.possibleDuplicates.length > 0 || outlet.nearbyOutlets.length > 0) && (
        <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
            Shared-Location / Duplicate Notice
          </div>
          {outlet.possibleDuplicates.length > 0 && (
            <p>
              Possible duplicate record(s) in <code className="rounded bg-white px-1">outlets.csv</code>:{' '}
              {outlet.possibleDuplicates.map((d, i) => (
                <React.Fragment key={d.outletCode}>
                  {i > 0 && ', '}
                  <button
                    onClick={() => onOpenOutlet(d.outletCode)}
                    className="font-semibold underline hover:text-navy-900"
                  >
                    {d.outletName} ({d.outletCode})
                  </button>{' '}
                  [{d.reason}]
                </React.Fragment>
              ))}
            </p>
          )}
          {outlet.nearbyOutlets.length > 0 && (
            <p>
              <strong>{outlet.nearbyOutlets.length}</strong> other outlet(s) sit within 250m of this
              pin ({outlet.nearbyOutlets.map((n) => `${n.outletCode}: ${n.distanceMeters}m`).join(', ')}
              ). GPS alone cannot confirm which specific counter was visited.
            </p>
          )}
        </div>
      )}

      {/* Billing KPIs + 6-Month Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-navy-900">6-Month Billing Performance</h2>
              <p className="text-xs text-slate-500">
                Missing months from <code className="font-mono">billing-monthly.csv</code> are plotted as 0.
              </p>
            </div>
            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
              {[
                ['value', 'Value (₹)'],
                ['units', 'Units']
              ].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setChartMetric(id)}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    chartMetric === id ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-[11px] font-medium text-slate-500">Total (6 Months)</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-navy-900">
                {formatINR(billing.totalValue, { compact: true })}
              </div>
              <div className="text-[11px] text-slate-500">{billing.totalUnits} units</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-[11px] font-medium text-slate-500">Latest (Jul 2026)</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-navy-900">
                {formatINR(billing.latestValue, { compact: true })}
              </div>
              <div className="text-[11px] text-slate-500">{billing.latestUnits} units</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-[11px] font-medium text-slate-500">Jun → Jul Change</div>
              <div
                className={`mt-1 flex items-center gap-1 font-mono text-lg font-bold tabular-nums ${
                  billing.momPct == null || billing.momPct === 0
                    ? 'text-slate-600'
                    : billing.momPct > 0
                    ? 'text-emerald-700'
                    : 'text-rose-700'
                }`}
              >
                <MomIcon className="h-4 w-4" />
                {billing.momPct == null ? '—' : `${billing.momPct > 0 ? '+' : ''}${billing.momPct}%`}
              </div>
              <div className="text-[11px] text-slate-500">Prev: {formatINR(billing.prevValue, { compact: true })}</div>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={outlet.monthlySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(v) =>
                    chartMetric === 'value' ? `${(v / 100000).toFixed(0)}L` : v
                  }
                />
                <Tooltip
                  formatter={(val) =>
                    chartMetric === 'value' ? [formatINR(val), 'Billing Value'] : [`${val} units`, 'Units']
                  }
                />
                <Bar dataKey={chartMetric} radius={[6, 6, 0, 0]}>
                  {outlet.monthlySeries.map((pt, i) => (
                    <Cell
                      key={pt.month}
                      fill={i === outlet.monthlySeries.length - 1 ? '#1E3A8A' : '#3B82F6'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Business Insights Card */}
        <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card lg:col-span-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-brand-600" />
            <h2 className="text-base font-semibold text-navy-900">Business Insights</h2>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-700">
            {billing.insights.map((ins) => (
              <li key={ins} className="rounded-lg border border-slate-100 bg-slate-50 p-3 leading-relaxed">
                {ins}
              </li>
            ))}
            {outlet.crossTerritoryVisitCount > 0 && (
              <li className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                Data note: <strong>{outlet.crossTerritoryVisitCount}</strong> of{' '}
                {outlet.importedVisitCount} imported visits were logged by a BDM from a different
                territory.
              </li>
            )}
          </ul>
          <div className="border-t border-slate-100 pt-3 text-xs text-slate-500">
            Monthly breakdown (Feb–Jul): {billing.billedMonthsCount}/6 months with recorded billing.
          </div>
        </div>
      </div>

      {/* Visit History (Separated: App-Created vs Read-Only Imported) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-navy-900">New App-Recorded Visits</h2>
            <span className="rounded bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
              {appVisits.length} saved
            </span>
          </div>
          {appVisits.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
              No visits recorded in this app yet for this outlet. Click <strong>START VISIT</strong>{' '}
              above to log your first verified discussion.
            </p>
          ) : (
            <div className="space-y-2.5">
              {appVisits.map((v) => (
                <div key={v.visitId} className="rounded-lg border border-brand-100 bg-brand-50/40 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {formatDateTime(v.completedAt || v.startTime)}
                    </span>
                    <span className="rounded bg-white px-2 py-0.5 font-medium text-brand-700 border border-brand-200">
                      {v.outcome?.orderStatus}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-700">{v.outcome?.summary}</p>
                  <div className="mt-1.5 text-slate-500">
                    BDM: {v.bdmName} · Payment: {v.outcome?.paymentStatus}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-navy-900">Imported Visit History</h2>
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              Read-only CSV ({importedHistory.length})
            </span>
          </div>
          {importedHistory.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
              No historical visits in visit-log.csv for this outlet.
            </p>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {importedHistory.slice(0, 25).map((v) => (
                <div key={v.visitId} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-medium text-slate-900">
                      {formatShortDate(v.visitDate)} · {v.checkIn || 'No time'} ({v.durationMins ?? '?'}m)
                    </span>
                    <span className="font-medium text-slate-600">{v.bdmName}</span>
                  </div>
                  <div className="mt-1 text-slate-700">
                    <strong>{v.purpose}</strong>
                    {v.remarks ? ` — ${v.remarks}` : ' — (no remarks)'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
