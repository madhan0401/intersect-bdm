import React, { useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  Store,
  Package,
  Clock,
  Phone,
  CheckCircle2,
  Bookmark,
  BookmarkCheck,
  Plus,
  Minus,
  Crosshair,
  FileBarChart2,
  PlayCircle,
  Sparkles,
  CalendarClock,
  AlertCircle
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  formatINR,
  formatShortDate,
  formatTimeOnly,
  haversineMeters
} from '../utils/formatters.js';

function shortName(name, max = 16) {
  if (!name) return 'Outlet';
  const clean = name.replace(/\s*\(.*?\)\s*/g, '').trim();
  if (clean.length <= max) return clean;
  return clean.split(/\s+/).slice(0, 2).join(' ').slice(0, max);
}

/**
 * Computes normalized SVG coordinates (x: 12..88, y: 24..72) for beat outlets
 * using real lat/lon when available, falling back smoothly to a neat wave layout.
 */
function computeMapPositions(outlets) {
  if (!outlets.length) return [];
  const withGps = outlets.filter((o) => o.hasGps);
  const hasSpread =
    withGps.length >= 2 &&
    (Math.max(...withGps.map((o) => o.lat)) - Math.min(...withGps.map((o) => o.lat)) > 0.002 ||
      Math.max(...withGps.map((o) => o.lon)) - Math.min(...withGps.map((o) => o.lon)) > 0.002);

  if (!hasSpread || withGps.length !== outlets.length) {
    // Graceful wavy left-to-right route layout matching the visual rhythm
    const waveY = [34, 52, 36, 62, 34, 54, 42, 60];
    return outlets.map((o, i) => {
      const x =
        outlets.length === 1 ? 50 : 12 + (i / Math.max(1, outlets.length - 1)) * 76;
      return {
        outlet: o,
        x,
        y: waveY[i % waveY.length]
      };
    });
  }

  // Compute route coordinates normalized nicely to SVG canvas so pins & labels never pile up
  const lats = outlets.map((o) => o.lat);
  const indexed = outlets.map((o, i) => ({ o, i }));
  indexed.sort((a, b) => a.o.lon - b.o.lon);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const latSpan = Math.max(0.001, maxLat - minLat);
  const waveY = [34, 52, 38, 60, 36, 54, 42, 58];

  const posMap = new Map();
  indexed.forEach(({ o }, rank) => {
    const x =
      outlets.length === 1 ? 50 : 11 + (rank / Math.max(1, outlets.length - 1)) * 78;
    const rawY = 62 - ((o.lat - minLat) / latSpan) * 34;
    const y = Math.min(64, Math.max(26, rawY * 0.6 + waveY[rank % waveY.length] * 0.4));
    posMap.set(o.outletCode, { x, y });
  });

  return outlets.map((o) => {
    const p = posMap.get(o.outletCode);
    return { outlet: o, x: p.x, y: p.y };
  });
}

export default function BeatPlanPage({
  data,
  selectedBdmCode,
  savedVisits,
  plannedCodes,
  draft,
  onTogglePlan,
  onOpenOutlet,
  onStartVisit,
  onGoToOutlets,
  onGoToReports,
  onGoToHistory
}) {
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'done' | 'pending'
  const [zoom, setZoom] = useState(1);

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

  const savedByOutlet = useMemo(() => {
    const map = new Map();
    for (const v of scopedSavedVisits) {
      if (!map.has(v.outletCode)) map.set(v.outletCode, v);
    }
    return map;
  }, [scopedSavedVisits]);

  // Build Beat Queue: prioritize user's planned outlets; otherwise top 6 priority outlets for this BDM
  const { beatOutlets, isAutoBeat } = useMemo(() => {
    const planned = scopedOutlets.filter((o) => plannedCodes.includes(o.outletCode));
    if (planned.length > 0) {
      return { beatOutlets: planned, isAutoBeat: false };
    }
    const prioritized = [...scopedOutlets]
      .sort((a, b) => {
        if (a.billing.needsFollowUp !== b.billing.needsFollowUp) {
          return a.billing.needsFollowUp ? -1 : 1;
        }
        return b.billing.totalValue - a.billing.totalValue;
      })
      .slice(0, 6);
    return { beatOutlets: prioritized, isAutoBeat: true };
  }, [scopedOutlets, plannedCodes]);

  const [selectedCode, setSelectedCode] = useState(beatOutlets[0]?.outletCode || null);

  useEffect(() => {
    if (!beatOutlets.some((o) => o.outletCode === selectedCode)) {
      setSelectedCode(beatOutlets[0]?.outletCode || null);
    }
  }, [beatOutlets, selectedCode]);

  const getBeatStatus = (outlet) => {
    if (savedByOutlet.has(outlet.outletCode)) return 'visited';
    if (draft?.outletCode === outlet.outletCode) return 'in_progress';
    if (outlet.outletCode === selectedCode) return 'current';
    if (outlet.billing.billingStatus === 'dormant') return 'missed';
    return 'pending';
  };

  const visitedCount = beatOutlets.filter((o) => savedByOutlet.has(o.outletCode)).length;
  const pendingCount = Math.max(0, beatOutlets.length - visitedCount);
  const progressPct =
    beatOutlets.length > 0 ? Math.round((visitedCount / beatOutlets.length) * 100) : 0;

  const filteredBeat = useMemo(() => {
    return beatOutlets.filter((o) => {
      const done = savedByOutlet.has(o.outletCode);
      if (filterTab === 'done') return done;
      if (filterTab === 'pending') return !done;
      return true;
    });
  }, [beatOutlets, filterTab, savedByOutlet]);

  const currentOutlet =
    beatOutlets.find((o) => o.outletCode === selectedCode) || beatOutlets[0] || null;

  const mapPoints = useMemo(() => computeMapPositions(beatOutlets), [beatOutlets]);

  // Real route span distance via Haversine across pins that have coordinates
  const routeDistanceKm = useMemo(() => {
    const gpsPins = beatOutlets.filter((o) => o.hasGps);
    if (gpsPins.length < 2) return 0;
    let totalMeters = 0;
    for (let i = 1; i < gpsPins.length; i++) {
      totalMeters += haversineMeters(
        gpsPins[i - 1].lat,
        gpsPins[i - 1].lon,
        gpsPins[i].lat,
        gpsPins[i].lon
      );
    }
    return Math.round((totalMeters / 1000) * 10) / 10;
  }, [beatOutlets]);

  // Average visit duration from real imported visit log for this BDM
  const avgDurationMins = useMemo(() => {
    const scopedVisits =
      selectedBdmCode === 'ALL'
        ? data.importedVisits
        : data.importedVisits.filter((v) => v.bdmCode === selectedBdmCode);
    const valid = scopedVisits
      .map((v) => v.durationMins)
      .filter((d) => typeof d === 'number' && d > 0 && d < 240);
    if (!valid.length) return 22;
    return Math.round(valid.reduce((a, b) => a + b, 0) / valid.length);
  }, [data.importedVisits, selectedBdmCode]);

  const beatTotalBilling = useMemo(
    () => beatOutlets.reduce((sum, o) => sum + (o.billing.totalValue || 0), 0),
    [beatOutlets]
  );

  const savedOrderTotal = useMemo(
    () =>
      scopedSavedVisits.reduce(
        (sum, v) => sum + (Number(v.outcome?.orderAmount) || 0),
        0
      ),
    [scopedSavedVisits]
  );

  const currentSavedVisit = currentOutlet
    ? savedByOutlet.get(currentOutlet.outletCode)
    : null;
  const currentPlanned = currentOutlet
    ? plannedCodes.includes(currentOutlet.outletCode)
    : false;
  const followUpCount = scopedOutlets.filter((o) => o.billing.needsFollowUp).length;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
      {/* LEFT SIDEBAR: Today's Beat Outlet Queue */}
      <aside className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card lg:col-span-4 xl:col-span-3 lg:max-h-[calc(100vh-148px)] lg:sticky lg:top-[128px]">
        <div className="border-b border-slate-100 p-4 pb-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.09em] text-slate-400">
              {activeBdm ? `TODAY'S BEAT — ${activeBdm.territory}` : "TODAY'S BEAT — ALL ZONES"}
            </span>
            {isAutoBeat && (
              <span
                title="Bookmark outlets to customize your personal beat plan"
                className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[9px] font-bold text-brand-700"
              >
                <Sparkles className="h-2.5 w-2.5" /> Priority
              </span>
            )}
          </div>
          <h2 className="mt-1 text-xl font-extrabold tracking-tight text-navy-900">
            {beatOutlets.length} Outlets Assigned
          </h2>

          {/* Progress Bar */}
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold">
            <span className="text-slate-500">
              {visitedCount} of {beatOutlets.length} visited
            </span>
            <span className="text-emerald-600">{progressPct}%</span>
          </div>
        </div>

        {/* Underline Filter Tabs */}
        <div className="flex border-b border-slate-100 px-3">
          {[
            { id: 'all', label: `All (${beatOutlets.length})` },
            { id: 'done', label: `Done (${visitedCount})` },
            { id: 'pending', label: `Pending (${pendingCount})` }
          ].map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setFilterTab(tab.id)}
                className={`relative flex-1 py-2.5 text-[11px] font-bold transition ${
                  active ? 'text-brand-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-t-full bg-brand-600" />
                )}
              </button>
            );
          })}
        </div>

        {/* Outlet List */}
        <div className="slim-scroll flex-1 divide-y divide-slate-100 overflow-y-auto">
          {filteredBeat.map((o, idx) => {
            const isSelected = currentOutlet?.outletCode === o.outletCode;
            const status = getBeatStatus(o);
            const visitRec = savedByOutlet.get(o.outletCode);
            const badgeNum = beatOutlets.findIndex((b) => b.outletCode === o.outletCode) + 1;

            return (
              <button
                key={o.outletCode}
                onClick={() => setSelectedCode(o.outletCode)}
                className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition ${
                  isSelected
                    ? 'border-l-4 border-l-brand-600 bg-[#EDF5FF]'
                    : 'border-l-4 border-l-transparent hover:bg-slate-50'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                    status === 'visited'
                      ? 'border border-emerald-300 bg-emerald-50 text-emerald-700'
                      : isSelected
                      ? 'border border-brand-500 bg-brand-600 text-white shadow-sm'
                      : 'border border-slate-200 bg-slate-100 text-slate-600'
                  }`}
                >
                  {status === 'visited' ? '✓' : badgeNum || idx + 1}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-bold text-slate-900">
                    {o.outletName}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500">
                    <MapPin className="h-3 w-3 shrink-0 text-rose-400" />
                    <span className="truncate">
                      {o.town} · {o.outletType}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                    {status === 'visited' && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 ring-1 ring-emerald-200">
                        ✓ Visited
                      </span>
                    )}
                    {status === 'in_progress' && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-800 ring-1 ring-amber-200">
                        ● In Progress
                      </span>
                    )}
                    {status !== 'visited' && status !== 'in_progress' && isSelected && (
                      <span className="rounded-full bg-brand-100 px-2 py-0.5 text-brand-700">
                        ● Selected
                      </span>
                    )}
                    {status !== 'visited' && !isSelected && status === 'missed' && (
                      <span className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-700 ring-1 ring-rose-200">
                        × Follow-Up
                      </span>
                    )}
                    {status !== 'visited' && !isSelected && status === 'pending' && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                        Pending
                      </span>
                    )}

                    <span className="text-slate-400">
                      {visitRec
                        ? formatTimeOnly(visitRec.completedAt || visitRec.startTime)
                        : o.lastImportedVisit
                        ? formatShortDate(o.lastImportedVisit.visitDate)
                        : 'No log'}
                    </span>

                    <span className="ml-auto font-mono text-[11px] font-bold text-emerald-600">
                      {formatINR(o.billing.totalValue, { compact: true })}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}

          {filteredBeat.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-500">
              No outlets in this filter tab yet.
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 bg-slate-50/70 p-3">
          <button
            onClick={onGoToOutlets}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-brand-700 transition hover:border-brand-300 hover:bg-brand-50"
          >
            + Manage Beat / Browse Outlets
          </button>
        </div>
      </aside>

      {/* RIGHT MAIN AREA */}
      <div className="space-y-4 lg:col-span-8 xl:col-span-9">
        {/* 1. VISUAL ROUTE MAP CARD */}
        <section className="route-map-bg overflow-hidden rounded-2xl border border-slate-200/90 shadow-card">
          <div className="route-map-grid relative h-[265px] w-full sm:h-[300px]">
            {/* Legend pill */}
            <div className="absolute left-3.5 top-3.5 z-10 inline-flex items-center gap-3 rounded-full bg-white/95 px-3.5 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200/80 backdrop-blur-sm">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Visited
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-brand-600" /> Current
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-400" /> Pending
              </span>
            </div>

            {/* Territory chip top-right */}
            <div className="absolute right-3.5 top-3.5 z-10 hidden items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200/80 sm:inline-flex">
              <MapPin className="h-3 w-3 text-brand-600" />
              <span>
                {activeBdm ? `${activeBdm.territory} Route` : 'Tamil Nadu Overview'}
              </span>
            </div>

            {/* Scalable Map Layer */}
            <div
              className="absolute inset-0 transition-transform duration-300"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
            >
              {/* Route connecting lines SVG */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="h-full w-full"
              >
                {mapPoints.map((pt, i) => {
                  if (i === mapPoints.length - 1) return null;
                  const next = mapPoints[i + 1];
                  const visitedSeg =
                    savedByOutlet.has(pt.outlet.outletCode) &&
                    (savedByOutlet.has(next.outlet.outletCode) ||
                      next.outlet.outletCode === currentOutlet?.outletCode);
                  return (
                    <line
                      key={`${pt.outlet.outletCode}-${next.outlet.outletCode}`}
                      x1={pt.x}
                      y1={pt.y}
                      x2={next.x}
                      y2={next.y}
                      stroke={visitedSeg ? '#10B981' : '#3B82F6'}
                      strokeWidth={visitedSeg ? '0.65' : '0.48'}
                      strokeDasharray={visitedSeg ? undefined : '1.6 1.2'}
                      strokeLinecap="round"
                      opacity={visitedSeg ? 0.95 : 0.7}
                    />
                  );
                })}
              </svg>

              {/* Clickable Outlet Pins */}
              {mapPoints.map((pt) => {
                const isVisited = savedByOutlet.has(pt.outlet.outletCode);
                const isCurrent = pt.outlet.outletCode === currentOutlet?.outletCode;
                const pinFill = isVisited
                  ? 'bg-emerald-500 ring-emerald-200'
                  : isCurrent
                  ? 'bg-brand-600 ring-brand-200 scale-110'
                  : 'bg-slate-400/90 ring-slate-200';

                return (
                  <button
                    key={pt.outlet.outletCode}
                    type="button"
                    onClick={() => setSelectedCode(pt.outlet.outletCode)}
                    style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                    className="group absolute -translate-x-1/2 -translate-y-full focus:outline-none"
                    title={`${pt.outlet.outletName} (${pt.outlet.town})`}
                  >
                    <div
                      className={`relative flex h-8 w-8 items-center justify-center rounded-full rounded-br-none -rotate-45 text-white shadow-lg ring-4 transition-transform group-hover:scale-110 ${pinFill}`}
                    >
                      <span className="rotate-45 text-[11px] font-bold">
                        {isVisited ? '✓' : isCurrent ? '●' : '•'}
                      </span>
                    </div>
                    <span
                      className={`pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold shadow-sm transition ${
                        isCurrent
                          ? 'z-10 bg-white text-brand-700 ring-1 ring-brand-200'
                          : 'bg-white/90 text-slate-700 ring-1 ring-slate-200/70'
                      }`}
                    >
                      {shortName(pt.outlet.outletName, 14)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Floating Primary CTA: GPS Check-In */}
            {currentOutlet && (
              <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center px-4">
                <button
                  onClick={() => onStartVisit(currentOutlet.outletCode)}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#0A6CE8] to-[#1E88FF] px-6 py-2.5 text-xs font-bold text-white shadow-pill transition hover:brightness-110 active:scale-[0.98] sm:text-sm"
                >
                  <MapPin className="h-4 w-4" />
                  <span>GPS Check-In — {shortName(currentOutlet.outletName, 22)}</span>
                </button>
              </div>
            )}

            {/* Map Zoom & Recenter Controls */}
            <div className="absolute bottom-3.5 right-3.5 z-10 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
                aria-label="Zoom in map"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
                aria-label="Zoom out map"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
                aria-label="Reset map view"
              >
                <Crosshair className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* 2. FOUR KPI STAT CARDS ROW */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card transition hover:shadow-card-hover">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Store className="h-4.5 w-4.5" />
            </div>
            <div className="mt-3 text-2xl font-extrabold tabular-nums tracking-tight text-navy-900">
              {visitedCount} / {beatOutlets.length}
            </div>
            <div className="mt-0.5 text-xs font-medium text-slate-500">Outlets Visited</div>
            <div className="mt-1 text-[11px] font-semibold text-emerald-600">
              {visitedCount === beatOutlets.length && beatOutlets.length > 0
                ? '✓ Beat completed'
                : pendingCount > 0
                ? `↑ ${pendingCount} remaining today`
                : 'Ready to start'}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card transition hover:shadow-card-hover">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Package className="h-4.5 w-4.5" />
            </div>
            <div className="mt-3 text-2xl font-extrabold tabular-nums tracking-tight text-navy-900">
              {savedOrderTotal > 0
                ? formatINR(savedOrderTotal, { compact: true })
                : formatINR(beatTotalBilling, { compact: true })}
            </div>
            <div className="mt-0.5 text-xs font-medium text-slate-500">
              {savedOrderTotal > 0 ? "Today's Orders Saved" : 'Beat 6m Billing Value'}
            </div>
            <div className="mt-1 text-[11px] font-semibold text-emerald-600">
              {savedOrderTotal > 0
                ? `${scopedSavedVisits.length} app visit${scopedSavedVisits.length === 1 ? '' : 's'} logged`
                : `${beatOutlets.filter((o) => o.billing.isBillingActive).length} active billing`}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card transition hover:shadow-card-hover">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
              <MapPin className="h-4.5 w-4.5" />
            </div>
            <div className="mt-3 text-2xl font-extrabold tabular-nums tracking-tight text-navy-900">
              {routeDistanceKm > 0 ? `${routeDistanceKm} km` : '—'}
            </div>
            <div className="mt-0.5 text-xs font-medium text-slate-500">Est. Route Distance</div>
            <div className="mt-1 text-[11px] font-semibold text-emerald-600">
              {activeBdm ? `${activeBdm.territory} zone span` : 'Multi-territory span'}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card transition hover:shadow-card-hover">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Clock className="h-4.5 w-4.5" />
            </div>
            <div className="mt-3 text-2xl font-extrabold tabular-nums tracking-tight text-navy-900">
              {avgDurationMins} min
            </div>
            <div className="mt-0.5 text-xs font-medium text-slate-500">Avg Visit Duration</div>
            <div className="mt-1 text-[11px] font-semibold text-brand-600">
              From historical visit log
            </div>
          </div>
        </section>

        {/* 3. TWO-COLUMN DETAIL ROW: Current Outlet + Quick Order / Billing Snapshot */}
        {currentOutlet && (
          <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {/* Current Outlet Card */}
            <div className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                  <Store className="h-4 w-4 text-sky-600" />
                  Current Outlet
                </div>
                <button
                  onClick={() => onOpenOutlet(currentOutlet.outletCode)}
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  View History
                </button>
              </div>

              <div className="mt-4 flex items-start gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-sky-400 text-white shadow-sm">
                  <Store className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-extrabold text-navy-900">
                    {currentOutlet.outletName}
                  </h3>
                  <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                    <span>
                      {currentOutlet.town} · {currentOutlet.ownerName}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[10px] font-bold text-brand-700">
                      {currentOutlet.outletType}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                      {currentOutlet.outletCode}
                    </span>
                    <StatusBadge status={currentOutlet.billing.billingStatus} />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => onStartVisit(currentOutlet.outletCode)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-600"
                >
                  <PlayCircle className="h-4 w-4" />
                  {currentSavedVisit ? 'Re-visit Store' : 'Capture Visit'}
                </button>
                {currentOutlet.phone ? (
                  <a
                    href={`tel:${currentOutlet.phone}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Phone className="h-3.5 w-3.5 text-slate-500" />
                    Call Store
                  </a>
                ) : (
                  <button
                    onClick={() => onOpenOutlet(currentOutlet.outletCode)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                  >
                    Open Profile
                  </button>
                )}
              </div>

              {/* Key-Value Metrics */}
              <div className="mt-5 divide-y divide-slate-100 text-xs">
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-slate-500">Latest Billing (Jul 26)</span>
                  <span className="font-mono font-bold text-emerald-600">
                    {formatINR(currentOutlet.billing.latestValue)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-slate-500">Credit Terms</span>
                  <span className="font-semibold text-navy-900">
                    {currentOutlet.creditLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-slate-500">Last Imported Visit</span>
                  <span className="font-semibold text-navy-900">
                    {currentOutlet.lastImportedVisit
                      ? formatShortDate(currentOutlet.lastImportedVisit.visitDate)
                      : 'None recorded'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-slate-500">Assigned BDM</span>
                  <span className="font-semibold text-slate-700">
                    {currentOutlet.assignedBdmName}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Billing / Visit Capture Card */}
            <div className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                  <Package className="h-4 w-4 text-amber-600" />
                  {currentSavedVisit ? 'Captured Visit Summary' : 'Recent Billing Snapshot'}
                </div>
                <button
                  onClick={() => onOpenOutlet(currentOutlet.outletCode)}
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  Full Chart
                </button>
              </div>

              {currentSavedVisit ? (
                <div className="mt-4 flex flex-1 flex-col justify-between">
                  <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-bold text-emerald-800">
                        <CheckCircle2 className="h-4 w-4" /> Visit Recorded in App
                      </span>
                      <span className="font-mono text-[11px] text-emerald-700">
                        {formatTimeOnly(currentSavedVisit.completedAt || currentSavedVisit.startTime)}
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">
                      {currentSavedVisit.outcome?.summary || 'Outcome recorded.'}
                    </p>
                    <div className="grid grid-cols-2 gap-2 border-t border-emerald-200/70 pt-2.5">
                      <div>
                        <span className="text-slate-500">Order Status</span>
                        <div className="font-bold text-navy-900">
                          {currentSavedVisit.outcome?.orderStatus}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-500">Payment</span>
                        <div className="font-bold text-navy-900">
                          {currentSavedVisit.outcome?.paymentStatus}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <button
                      onClick={onGoToHistory}
                      className="rounded-full bg-brand-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-700"
                    >
                      View Visit Log
                    </button>
                    <button
                      onClick={() => onStartVisit(currentOutlet.outletCode)}
                      className="rounded-full bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-600"
                    >
                      + Log Follow-Up
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex flex-1 flex-col justify-between">
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 text-xs">
                    {currentOutlet.monthlySeries.slice(-4).map((m) => (
                      <div key={m.month} className="flex items-center justify-between py-2.5">
                        <span className="font-semibold text-slate-700">{m.label} Billing</span>
                        <span className="text-slate-500">{m.units} units</span>
                        <span className="font-mono font-bold text-navy-900">
                          {formatINR(m.value, { compact: true })}
                        </span>
                      </div>
                    ))}
                    <div className="flex items-center justify-between py-3 text-[13px]">
                      <span className="font-bold text-navy-900">6-Month Total</span>
                      <span className="font-mono font-extrabold text-emerald-600">
                        {formatINR(currentOutlet.billing.totalValue)}
                      </span>
                    </div>
                  </div>

                  {currentOutlet.billing.insights[0] && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-900">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>{currentOutlet.billing.insights[0]}</span>
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => onTogglePlan(currentOutlet.outletCode)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold transition ${
                        currentPlanned
                          ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200 hover:bg-brand-100'
                          : 'bg-brand-600 text-white shadow-sm hover:bg-brand-700'
                      }`}
                    >
                      {currentPlanned ? (
                        <>
                          <BookmarkCheck className="h-3.5 w-3.5" /> In Plan
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" /> Add to Plan
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => onStartVisit(currentOutlet.outletCode)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-600"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Start &amp; Sync
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 4. TWO-COLUMN SUMMARY ROW: Route Timeline + Day Summary */}
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {/* Route Timeline Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <CalendarClock className="h-4 w-4 text-sky-600" />
                Route Timeline
              </div>
              <button
                onClick={onGoToOutlets}
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                Full Directory
              </button>
            </div>

            <div className="mt-4 space-y-0">
              {beatOutlets.slice(0, 6).map((o, idx) => {
                const isVisited = savedByOutlet.has(o.outletCode);
                const isCurrent = o.outletCode === currentOutlet?.outletCode;
                const isLast = idx === Math.min(5, beatOutlets.length - 1);
                return (
                  <button
                    key={o.outletCode}
                    onClick={() => setSelectedCode(o.outletCode)}
                    className="group flex w-full items-stretch gap-3 text-left"
                  >
                    <div className="flex flex-col items-center">
                      <span
                        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ring-4 ${
                          isVisited
                            ? 'bg-emerald-500 ring-emerald-100'
                            : isCurrent
                            ? 'bg-brand-600 ring-brand-100'
                            : 'bg-slate-300 ring-slate-100'
                        }`}
                      />
                      {!isLast && <span className="my-1 w-0.5 flex-1 bg-slate-200" />}
                    </div>
                    <div className="flex-1 pb-3.5">
                      <div className="text-xs font-bold text-slate-900 group-hover:text-brand-700">
                        {o.outletName}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {o.lastImportedVisit
                          ? formatShortDate(o.lastImportedVisit.visitDate)
                          : 'No log'}{' '}
                        · {o.town}
                      </div>
                    </div>
                    <div className="pt-0.5 text-[11px] font-mono font-semibold text-slate-500">
                      {formatINR(o.billing.totalValue, { compact: true })}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Day Summary Card */}
          <div className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <FileBarChart2 className="h-4 w-4 text-brand-600" />
                Day Summary
              </div>
              <button
                onClick={onGoToReports}
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                Full Report
              </button>
            </div>

            <div className="mt-4 flex-1 divide-y divide-slate-100 text-xs">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">Beat Territory</span>
                <span className="font-bold text-navy-900">
                  {activeBdm ? `${activeBdm.territory} Zone` : 'All 12 Territories'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">Active BDM</span>
                <span className="font-bold text-navy-900">
                  {activeBdm ? activeBdm.name : 'All BDMs'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">Productive Visits</span>
                <span className="font-bold text-emerald-600">
                  {visitedCount} / {beatOutlets.length} visited
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">Orders Captured</span>
                <span className="font-bold text-emerald-600">
                  {scopedSavedVisits.length} visit{scopedSavedVisits.length === 1 ? '' : 's'} ·{' '}
                  {formatINR(savedOrderTotal, { compact: true })}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">Needs Follow-Up</span>
                <span className="font-bold text-navy-900">
                  {followUpCount} outlet{followUpCount === 1 ? '' : 's'} in zone
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">Offline Cached</span>
                <span className="font-semibold text-amber-700">
                  {savedVisits.length} saved locally
                </span>
              </div>
            </div>

            <button
              onClick={onGoToReports}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0A6CE8] to-[#1E88FF] px-5 py-2.5 text-xs font-bold text-white shadow-pill transition hover:brightness-110"
            >
              <FileBarChart2 className="h-4 w-4" />
              View Day Summary &amp; Reports
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
