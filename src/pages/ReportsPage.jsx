import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { Download, BarChart3, CheckCircle2, FileSpreadsheet, AlertTriangle } from 'lucide-react';
import { formatINR } from '../utils/formatters.js';

const STATUS_COLORS = {
  active: '#10B981',
  declining: '#F59E0B',
  missed_latest: '#F97316',
  dormant: '#EF4444',
  no_billing: '#94A3B8'
};

const STATUS_LABELS = {
  active: 'Active',
  declining: 'Declining',
  missed_latest: 'Missed Jul',
  dormant: 'No Recent Billing',
  no_billing: 'No Billing (6m)'
};

function exportSavedVisitsCsv(visits) {
  const headers = [
    'Visit ID',
    'Outlet Code',
    'Outlet Name',
    'BDM Code',
    'BDM Name',
    'Start Time',
    'Completed At',
    'GPS Status',
    'Latitude',
    'Longitude',
    'Order Status',
    'Order Amount',
    'Payment Status',
    'Payment Amount',
    'Summary',
    'Agreed Actions',
    'Next Follow-Up'
  ];
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = visits.map((v) =>
    [
      v.visitId,
      v.outletCode,
      v.outletName,
      v.bdmCode,
      v.bdmName,
      v.startTime,
      v.completedAt,
      v.gps?.status || '',
      v.gps?.lat ?? '',
      v.gps?.lon ?? '',
      v.outcome?.orderStatus || '',
      v.outcome?.orderAmount || '',
      v.outcome?.paymentStatus || '',
      v.outcome?.paymentAmount || '',
      v.outcome?.summary || '',
      v.outcome?.agreedActions || '',
      v.outcome?.nextFollowUpDate || ''
    ]
      .map(escape)
      .join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `intersect-saved-visits-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsPage({ data, selectedBdmCode, savedVisits, onNavigate }) {
  const [metric, setMetric] = useState('value'); // 'value' | 'units'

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

  const monthlyData = useMemo(() => {
    const months = data.monthlyTotals.map((m) => ({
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

  const statusBreakdown = useMemo(() => {
    const counts = { active: 0, declining: 0, missed_latest: 0, dormant: 0, no_billing: 0 };
    for (const o of scopedOutlets) {
      counts[o.billing.billingStatus] = (counts[o.billing.billingStatus] || 0) + 1;
    }
    return Object.entries(counts)
      .filter(([, count]) => count > 0)
      .map(([key, count]) => ({
        key,
        name: STATUS_LABELS[key],
        value: count,
        color: STATUS_COLORS[key]
      }));
  }, [scopedOutlets]);

  const territoryLeaderboard = useMemo(() => {
    const map = new Map();
    for (const b of data.bdms) {
      map.set(b.bdmCode, {
        bdmCode: b.bdmCode,
        name: b.name,
        territory: b.territory,
        outlets: 0,
        active: 0,
        followUp: 0,
        totalValue: 0,
        latestValue: 0,
        appVisits: 0
      });
    }
    for (const o of data.outlets) {
      const row = map.get(o.assignedBdmCode);
      if (!row) continue;
      row.outlets++;
      if (o.billing.isBillingActive) row.active++;
      if (o.billing.needsFollowUp) row.followUp++;
      row.totalValue += o.billing.totalValue;
      row.latestValue += o.billing.latestValue;
    }
    for (const v of savedVisits) {
      const row = map.get(v.bdmCode);
      if (row) row.appVisits++;
    }
    return [...map.values()].sort((a, b) => b.totalValue - a.totalValue);
  }, [data.bdms, data.outlets, savedVisits]);

  const savedOrderTotal = scopedSavedVisits.reduce(
    (s, v) => s + (Number(v.outcome?.orderAmount) || 0),
    0
  );
  const savedPaymentTotal = scopedSavedVisits.reduce(
    (s, v) => s + (Number(v.outcome?.paymentAmount) || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">
            Reports &amp; Analytics
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            {activeBdm ? `${activeBdm.name} — ${activeBdm.territory}` : 'All 12 Territories'} ·
            Billing period Feb 2026 – Jul 2026
          </p>
        </div>
        <button
          disabled={savedVisits.length === 0}
          onClick={() => exportSavedVisitsCsv(savedVisits)}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#0A6CE8] to-[#1E88FF] px-5 py-2.5 text-xs font-bold text-white shadow-pill transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          Export App Visits CSV ({savedVisits.length})
        </button>
      </div>

      {/* App Visit Summary Strip */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card">
          <div className="text-xs font-semibold text-slate-500">App Visits Completed</div>
          <div className="mt-1.5 text-2xl font-extrabold tabular-nums text-navy-900">
            {scopedSavedVisits.length}
          </div>
          <div className="text-[11px] font-medium text-emerald-600">Saved in LocalStorage</div>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card">
          <div className="text-xs font-semibold text-slate-500">Orders Captured</div>
          <div className="mt-1.5 text-2xl font-extrabold tabular-nums text-navy-900">
            {formatINR(savedOrderTotal, { compact: true })}
          </div>
          <div className="text-[11px] text-slate-500">From completed app visits</div>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card">
          <div className="text-xs font-semibold text-slate-500">Payments Collected</div>
          <div className="mt-1.5 text-2xl font-extrabold tabular-nums text-navy-900">
            {formatINR(savedPaymentTotal, { compact: true })}
          </div>
          <div className="text-[11px] text-slate-500">Logged during check-ins</div>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card">
          <div className="text-xs font-semibold text-slate-500">Imported Visits (CSV)</div>
          <div className="mt-1.5 text-2xl font-extrabold tabular-nums text-navy-900">
            {data.dataQuality.totalImportedVisits.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500">Read-only historical records</div>
        </div>
      </section>

      {/* Charts Split */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4.5 w-4.5 text-brand-600" />
              <h2 className="text-base font-bold text-navy-900">Monthly Billing Volume</h2>
            </div>
            <div className="flex rounded-full border border-slate-200 bg-slate-50 p-0.5 text-xs">
              {[
                ['value', 'Value (₹)'],
                ['units', 'Units']
              ].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setMetric(id)}
                  className={`rounded-full px-3 py-1 font-semibold transition ${
                    metric === id ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(v) =>
                    metric === 'value' ? formatINR(v, { compact: true }).replace('₹', '') : v
                  }
                />
                <Tooltip
                  formatter={(val) =>
                    metric === 'value' ? [formatINR(val), 'Billing Value'] : [`${val} units`, 'Units']
                  }
                  contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0' }}
                />
                <Bar dataKey={metric} radius={[8, 8, 0, 0]}>
                  {monthlyData.map((m, idx) => (
                    <Cell
                      key={m.label}
                      fill={idx === monthlyData.length - 1 ? '#0B70E5' : '#60A5FA'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card lg:col-span-5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
            <h2 className="text-base font-bold text-navy-900">Outlet Status Breakdown</h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Distribution across {scopedOutlets.length} assigned outlets
          </p>
          <div className="mt-2 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {statusBreakdown.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Territory Leaderboard */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4.5 w-4.5 text-brand-600" />
            <h2 className="text-base font-bold text-navy-900">Territory Performance Summary</h2>
          </div>
          <button
            onClick={() => onNavigate('outlets')}
            className="text-xs font-bold text-brand-600 hover:underline"
          >
            Browse All Outlets
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">BDM</th>
                <th className="px-3 py-3">Territory</th>
                <th className="px-3 py-3 text-right">Outlets</th>
                <th className="px-3 py-3 text-right">Active</th>
                <th className="px-3 py-3 text-right">Follow-Up</th>
                <th className="px-3 py-3 text-right">6m Billing</th>
                <th className="px-3 py-3 text-right">Jul 26</th>
                <th className="px-5 py-3 text-right">App Visits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {territoryLeaderboard.map((row) => (
                <tr
                  key={row.bdmCode}
                  className={row.bdmCode === selectedBdmCode ? 'bg-brand-50/70' : 'hover:bg-slate-50'}
                >
                  <td className="px-5 py-3 font-bold text-slate-900">
                    {row.name}
                    <span className="ml-1.5 font-mono text-[10px] font-normal text-slate-400">
                      {row.bdmCode}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-slate-600">{row.territory}</td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700">
                    {row.outlets}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                    {row.active}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-rose-600 font-semibold">
                    {row.followUp}
                  </td>
                  <td className="px-3 py-3 text-right font-mono font-bold tabular-nums text-navy-900">
                    {formatINR(row.totalValue, { compact: true })}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600">
                    {formatINR(row.latestValue, { compact: true })}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-brand-700">
                      {row.appVisits}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Honest Data Quality Note Card */}
      <section className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-xs text-amber-900">
        <div className="flex items-center gap-2 font-bold">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          Data Source &amp; Quality Summary
        </div>
        <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-4">
          <span>Outlets: <strong>{data.dataQuality.totalOutlets}</strong></span>
          <span>Missing GPS: <strong>{data.dataQuality.missingGpsCount}</strong></span>
          <span>Missing Phones: <strong>{data.dataQuality.missingPhoneCount}</strong></span>
          <span>Nearby (&le;250m): <strong>{data.dataQuality.sharedWallOutletCount}</strong></span>
          <span>Status Mismatches: <strong>{data.dataQuality.statusMismatchCount}</strong></span>
          <span>Possible Duplicates: <strong>{data.dataQuality.duplicatePairCount}</strong></span>
          <span>Billing Rows: <strong>{data.dataQuality.totalBillingRows.toLocaleString()}</strong></span>
          <span>Imported Visits: <strong>{data.dataQuality.totalImportedVisits.toLocaleString()}</strong></span>
        </div>
      </section>
    </div>
  );
}
