import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import {
  Route,
  Store,
  ClipboardList,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  PlayCircle,
  CalendarCheck
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatINR, formatShortDate } from '../utils/formatters.js';

export default function HomePage({
  data,
  selectedBdmCode,
  savedVisits,
  plannedCodes,
  onNavigate,
  onOpenOutlet,
  onStartVisit
}) {
  const activeBdm =
    selectedBdmCode !== 'ALL' ? data.bdmByCode.get(selectedBdmCode) : null;

  const scopedOutlets = useMemo(() => {
    if (selectedBdmCode === 'ALL') return data.outlets;
    return data.outlets.filter((o) => o.assignedBdmCode === selectedBdmCode);
  }, [data.outlets, selectedBdmCode]);

  const scopedSavedVisits = useMemo(() => {
    if (selectedBdmCode === 'ALL') return savedVisits;
    return savedVisits.filter((v) => v.bdmCode === selectedBdmCode);
  }, [savedVisits, selectedBdmCode]);

  const activeCount = scopedOutlets.filter((o) => o.billing.isBillingActive).length;
  const followUpOutlets = useMemo(
    () =>
      scopedOutlets
        .filter((o) => o.billing.needsFollowUp)
        .sort((a, b) => b.billing.totalValue - a.billing.totalValue),
    [scopedOutlets]
  );

  const total6mValue = useMemo(
    () => scopedOutlets.reduce((s, o) => s + (o.billing.totalValue || 0), 0),
    [scopedOutlets]
  );

  const trendSeries = useMemo(() => {
    const months = data.monthlyTotals.map((m) => ({
      month: m.month,
      label: m.label,
      value: 0,
      units: 0
    }));
    for (const o of scopedOutlets) {
      o.monthlySeries.forEach((pt, idx) => {
        if (months[idx]) {
          months[idx].value += pt.value;
          months[idx].units += pt.units;
        }
      });
    }
    return months;
  }, [data.monthlyTotals, scopedOutlets]);

  const plannedInScope = scopedOutlets.filter((o) =>
    plannedCodes.includes(o.outletCode)
  ).length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="overflow-hidden rounded-2xl border border-brand-200/60 bg-gradient-to-r from-[#0062DF] via-[#0B77F2] to-[#0296E6] p-6 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-50 ring-1 ring-white/25">
              {activeBdm ? `${activeBdm.territory} Territory` : 'All 12 Territories'}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {activeBdm ? `Welcome back, ${activeBdm.name}` : 'Field Visit Overview'}
            </h1>
            <p className="mt-1.5 text-sm text-blue-100">
              Your workspace is organized into clean menu views. Jump straight into your Beat Plan
              to check in, browse all outlets, or inspect monthly billing reports.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => onNavigate('beat_plan')}
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-brand-700 shadow-sm transition hover:bg-blue-50 sm:text-sm"
            >
              <Route className="h-4 w-4" />
              Open Beat Plan
            </button>
            <button
              onClick={() => onNavigate('outlets')}
              className="inline-flex items-center gap-2 rounded-full bg-white/15 px-5 py-2.5 text-xs font-bold text-white ring-1 ring-white/30 transition hover:bg-white/25 sm:text-sm"
            >
              <Store className="h-4 w-4" />
              Browse Outlets
            </button>
          </div>
        </div>
      </section>

      {/* Quick Menu Hub Cards */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          {
            id: 'beat_plan',
            title: 'Beat Plan',
            desc: `${plannedInScope > 0 ? plannedInScope : Math.min(6, scopedOutlets.length)} outlets in queue · Route map`,
            icon: Route,
            iconClass: 'bg-sky-50 text-sky-600'
          },
          {
            id: 'outlets',
            title: 'Outlets Directory',
            desc: `${scopedOutlets.length} retail counters · Filter & sort`,
            icon: Store,
            iconClass: 'bg-indigo-50 text-indigo-600'
          },
          {
            id: 'history',
            title: 'Visit History',
            desc: `${scopedSavedVisits.length} app-saved · CSV log viewer`,
            icon: ClipboardList,
            iconClass: 'bg-emerald-50 text-emerald-600'
          },
          {
            id: 'reports',
            title: 'Reports & Export',
            desc: '6-month billing charts & CSV export',
            icon: BarChart3,
            iconClass: 'bg-amber-50 text-amber-600'
          }
        ].map(({ id, title, desc, icon: Icon, iconClass }) => (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            className="group flex flex-col rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card-hover"
          >
            <div className="flex items-center justify-between">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconClass}`}>
                <Icon className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
            </div>
            <h2 className="mt-3 text-sm font-bold text-navy-900 group-hover:text-brand-700">
              {title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">{desc}</p>
          </button>
        ))}
      </section>

      {/* 4 Clean KPI Cards */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          {
            label: '6m Total Billing',
            value: formatINR(total6mValue, { compact: true }),
            sub: 'Feb 2026 – Jul 2026',
            icon: TrendingUp,
            tone: 'bg-sky-50 text-sky-600'
          },
          {
            label: 'Billing Active',
            value: activeCount,
            sub: `of ${scopedOutlets.length} assigned outlets`,
            icon: CheckCircle2,
            tone: 'bg-emerald-50 text-emerald-600'
          },
          {
            label: 'Needs Follow-Up',
            value: followUpOutlets.length,
            sub: 'Declining, missed Jul, or dormant',
            icon: AlertCircle,
            tone: 'bg-rose-50 text-rose-500'
          },
          {
            label: 'App-Saved Visits',
            value: scopedSavedVisits.length,
            sub: `${plannedInScope} planned for today`,
            icon: CalendarCheck,
            tone: 'bg-amber-50 text-amber-600'
          }
        ].map(({ label, value, sub, icon: Icon, tone }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card"
          >
            <div className="flex items-start justify-between">
              <span className="text-xs font-semibold text-slate-500">{label}</span>
              <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${tone}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-extrabold tabular-nums text-navy-900">{value}</div>
            <div className="mt-0.5 text-[11px] text-slate-500">{sub}</div>
          </div>
        ))}
      </section>

      {/* Chart + Priority Queue Split */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* 6-Month Billing Trend */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-navy-900">6-Month Billing Trend</h2>
              <p className="text-xs text-slate-500">
                Aggregated monthly billing from{' '}
                <code className="font-mono text-[11px]">billing-monthly.csv</code>
              </p>
            </div>
            <button
              onClick={() => onNavigate('reports')}
              className="text-xs font-bold text-brand-600 hover:underline"
            >
              Full Analytics
            </button>
          </div>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendSeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="billingGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0B70E5" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0B70E5" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(v) => formatINR(v, { compact: true }).replace('₹', '')}
                />
                <Tooltip
                  formatter={(val) => [formatINR(val), 'Billing Value']}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 8px 24px rgba(15,23,42,0.08)'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#0B70E5"
                  strokeWidth={2.5}
                  fill="url(#billingGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Top 5 Priority Follow-Ups */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-navy-900">Priority Follow-Ups</h2>
              <p className="text-xs text-slate-500">Top outlets needing BDM attention</p>
            </div>
            <button
              onClick={() => onNavigate('beat_plan')}
              className="text-xs font-bold text-brand-600 hover:underline"
            >
              Open Beat Plan
            </button>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {followUpOutlets.slice(0, 5).map((o) => (
              <div
                key={o.outletCode}
                className="flex items-center justify-between gap-3 py-3"
              >
                <button
                  onClick={() => onOpenOutlet(o.outletCode)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="truncate text-xs font-bold text-slate-900 hover:text-brand-700">
                    {o.outletName}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                    <StatusBadge status={o.billing.billingStatus} />
                    <span>{o.town}</span>
                    <span>·</span>
                    <span>
                      {o.lastImportedVisit ? formatShortDate(o.lastImportedVisit.visitDate) : 'No log'}
                    </span>
                  </div>
                </button>
                <button
                  onClick={() => onStartVisit(o.outletCode)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-600"
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  Visit
                </button>
              </div>
            ))}
            {followUpOutlets.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-500">
                All assigned outlets are currently healthy!
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
