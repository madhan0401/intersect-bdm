import React, { useState } from 'react';
import {
  MapPin,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowRight,
  ArrowLeft,
  ShieldAlert
} from 'lucide-react';
import VisitProgress from '../components/VisitProgress.jsx';
import { formatDateTime, haversineMeters } from '../utils/formatters.js';

export default function StartVisitPage({
  outlet,
  draft,
  bdmList,
  onUpdateDraft,
  onCancelDraft,
  onContinue,
  onSaveProgress
}) {
  const [locating, setLocating] = useState(false);

  if (!outlet || !draft) return null;

  const requestGps = () => {
    if (!navigator.geolocation) {
      onUpdateDraft({
        gps: {
          status: 'error',
          error: 'Browser Geolocation is not supported on this device/browser.',
          lat: null,
          lon: null,
          accuracy: null,
          capturedAt: null,
          distanceFromPinMeters: null
        }
      });
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const accuracy = Math.round(pos.coords.accuracy);
        const dist = outlet.hasGps
          ? Math.round(haversineMeters(lat, lon, outlet.lat, outlet.lon))
          : null;
        onUpdateDraft({
          gps: {
            status: 'captured',
            error: null,
            lat,
            lon,
            accuracy,
            capturedAt: new Date().toISOString(),
            distanceFromPinMeters: dist
          }
        });
        setLocating(false);
      },
      (err) => {
        let msg = 'Unable to capture GPS location.';
        if (err.code === 1) {
          msg = 'GPS permission was denied. Enable location access in your browser settings to record coordinates, or continue with GPS marked unverified.';
        } else if (err.code === 2) {
          msg = 'Location position is currently unavailable. Check device GPS / network signal.';
        } else if (err.code === 3) {
          msg = 'Location request timed out. Please try again.';
        }
        onUpdateDraft({
          gps: {
            status: 'denied',
            error: msg,
            lat: null,
            lon: null,
            accuracy: null,
            capturedAt: null,
            distanceFromPinMeters: null
          }
        });
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const gps = draft.gps || { status: 'idle' };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <button
          onClick={onCancelDraft}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Outlet
        </button>
        <button
          type="button"
          onClick={onSaveProgress}
          className="text-xs font-medium text-brand-600 hover:underline"
        >
          Save draft
        </button>
      </div>

      <VisitProgress currentStep="start_visit" />

      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-card space-y-5">
        <div>
          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
            {outlet.outletCode}
          </span>
          <h1 className="mt-2 text-xl font-bold text-navy-900">{outlet.outletName}</h1>
          <p className="text-sm text-slate-600">
            {outlet.town} · {outlet.outletType}
          </p>
        </div>

        {/* Session Meta */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              Visit Start Time
            </div>
            <div className="mt-1 font-mono text-sm font-semibold text-navy-900">
              {formatDateTime(draft.startTime)}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <label htmlFor="visit-bdm" className="block text-xs font-medium text-slate-500">
              Visiting BDM
            </label>
            <select
              id="visit-bdm"
              value={draft.bdmCode}
              onChange={(e) => {
                const b = bdmList.find((x) => x.bdmCode === e.target.value);
                onUpdateDraft({
                  bdmCode: b?.bdmCode || '',
                  bdmName: b?.name || 'Unknown'
                });
              }}
              className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-sm font-medium text-slate-900"
            >
              {bdmList.map((b) => (
                <option key={b.bdmCode} value={b.bdmCode}>
                  {b.name} ({b.territory})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* GPS Capture Block */}
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
              <MapPin className="h-4 w-4 text-brand-600" />
              Browser GPS Capture
            </div>
            <button
              type="button"
              disabled={locating}
              onClick={requestGps}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
            >
              {locating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Locating…
                </>
              ) : gps.status === 'captured' ? (
                'Re-capture GPS'
              ) : (
                'Capture GPS Location'
              )}
            </button>
          </div>

          {gps.status === 'idle' && (
            <p className="text-xs text-slate-600">
              Tap <strong>Capture GPS Location</strong> to request browser permission and log your
              coordinates with this visit.
            </p>
          )}

          {gps.status === 'captured' && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                Coordinates Captured
              </div>
              <div className="font-mono">
                Lat: {gps.lat.toFixed(6)} · Lon: {gps.lon.toFixed(6)}
                {gps.accuracy != null ? ` · Accuracy: ±${gps.accuracy}m` : ''}
              </div>
              {gps.distanceFromPinMeters != null && (
                <div>
                  Distance from reference CSV pin:{' '}
                  <strong>
                    {gps.distanceFromPinMeters >= 1000
                      ? `${(gps.distanceFromPinMeters / 1000).toFixed(2)} km`
                      : `${gps.distanceFromPinMeters} m`}
                  </strong>
                </div>
              )}
              {!outlet.hasGps && (
                <div className="text-amber-800">
                  Note: Reference GPS is missing in outlets.csv, so distance cannot be computed yet.
                </div>
              )}
            </div>
          )}

          {(gps.status === 'denied' || gps.status === 'error') && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <div className="flex items-center gap-1.5 font-semibold">
                <XCircle className="h-4 w-4 shrink-0" />
                GPS Not Captured
              </div>
              <p className="mt-1 leading-relaxed">{gps.error}</p>
            </div>
          )}
        </div>

        {/* Honest Verification Limitation Callout */}
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-1.5">
          <div className="flex items-center gap-1.5 font-semibold">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" />
            GPS Verification Limitation (Shared Buildings)
          </div>
          <p className="leading-relaxed">
            GPS coordinates alone <strong>do not prove</strong> which exact shop was visited. In
            dense retail streets (such as Madurai), multiple iPhone outlets can sit side-by-side or
            share coordinates within normal phone GPS drift (±20–50m).
          </p>
          {outlet.nearbyOutlets.length > 0 && (
            <p className="flex items-start gap-1.5 font-medium">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              This outlet has {outlet.nearbyOutlets.length} other supplied outlet(s) within 250m (
              {outlet.nearbyOutlets.map((n) => `${n.outletCode}: ${n.distanceMeters}m`).join(', ')}).
            </p>
          )}
          <p className="text-[11px] text-amber-800">
            Future-ready data model: each saved visit reserves{' '}
            <code className="rounded bg-white px-1 font-mono">qrVerification</code> and{' '}
            <code className="rounded bg-white px-1 font-mono">ownerConfirmation</code> fields so
            counter-specific QR scanning or owner OTP can be plugged in later.
          </p>
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0A6CE8] to-[#1E88FF] px-5 py-3 text-sm font-bold text-white shadow-pill transition hover:brightness-110"
        >
          Continue to Business Checklist
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
