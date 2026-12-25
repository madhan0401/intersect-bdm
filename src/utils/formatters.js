export function formatINR(value, { compact = false } = {}) {
  const n = Number(value) || 0;
  if (compact) {
    if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
    if (n >= 100000) return `₹${(n / 100000).toFixed(1)} L`;
    if (n >= 1000) return `₹${(n / 1000).toFixed(0)}k`;
  }
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

export function formatShortDate(iso) {
  if (!iso) return '—';
  const s = String(iso).slice(0, 10);
  const d = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function formatTimeOnly(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export function formatDuration(startIso, endIso) {
  if (!startIso || !endIso) return '—';
  const diffMs = Math.max(0, new Date(endIso).getTime() - new Date(startIso).getTime());
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) {
    const secs = Math.max(1, Math.round(diffMs / 1000));
    return `${secs} sec`;
  }
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
}

export function haversineMeters(lat1, lon1, lat2, lon2) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function billingStatusMeta(status) {
  switch (status) {
    case 'active':
      return {
        label: 'Active',
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500'
      };
    case 'declining':
      return {
        label: 'Declining',
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        dot: 'bg-amber-500'
      };
    case 'missed_latest':
      return {
        label: 'Missed Jul',
        badge: 'bg-orange-50 text-orange-800 border-orange-200',
        dot: 'bg-orange-500'
      };
    case 'dormant':
      return {
        label: 'No Recent Billing',
        badge: 'bg-rose-50 text-rose-700 border-rose-200',
        dot: 'bg-rose-500'
      };
    default:
      return {
        label: 'No Billing (6m)',
        badge: 'bg-slate-100 text-slate-600 border-slate-200',
        dot: 'bg-slate-400'
      };
  }
}

export function formatMonthLabel(ym) {
  const map = {
    '2026-02': 'Feb 26',
    '2026-03': 'Mar 26',
    '2026-04': 'Apr 26',
    '2026-05': 'May 26',
    '2026-06': 'Jun 26',
    '2026-07': 'Jul 26'
  };
  return map[ym] || ym;
}
