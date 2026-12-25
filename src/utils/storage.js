/**
 * LocalStorage persistence layer for Intersect BDM Field Visit Management.
 * Keeps newly created visits, active draft session, and user-created visit plans
 * strictly separate from the read-only imported CSV datasets.
 */

const VISITS_KEY = 'intersect_bdm_saved_visits_v1';
const DRAFT_KEY = 'intersect_bdm_active_draft_v1';
const PLAN_KEY = 'intersect_bdm_planned_outlets_v1';

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadSavedVisits() {
  const data = safeRead(VISITS_KEY, []);
  return Array.isArray(data) ? data : [];
}

export function saveCompletedVisit(visitRecord) {
  const existing = loadSavedVisits();
  // Prevent accidental duplicate visit submissions using idempotency key (visitId or submissionKey)
  if (
    existing.some(
      (v) =>
        v.visitId === visitRecord.visitId ||
        (visitRecord.submissionKey && v.submissionKey === visitRecord.submissionKey)
    )
  ) {
    return { saved: false, duplicate: true, visits: existing };
  }
  const updated = [visitRecord, ...existing];
  safeWrite(VISITS_KEY, updated);
  return { saved: true, duplicate: false, visits: updated };
}

export function deleteSavedVisit(visitId) {
  const updated = loadSavedVisits().filter((v) => v.visitId !== visitId);
  safeWrite(VISITS_KEY, updated);
  return updated;
}

export function loadActiveDraft() {
  return safeRead(DRAFT_KEY, null);
}

export function saveActiveDraft(draft) {
  if (!draft) {
    localStorage.removeItem(DRAFT_KEY);
    return true;
  }
  return safeWrite(DRAFT_KEY, { ...draft, savedAt: new Date().toISOString() });
}

export function clearActiveDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * App-created visit plan (strictly separated from imported CSV data,
 * since the supplied CSVs do NOT include a daily planned schedule).
 */
export function loadPlannedOutletCodes() {
  const data = safeRead(PLAN_KEY, []);
  return Array.isArray(data) ? data : [];
}

export function togglePlannedOutletCode(outletCode) {
  const current = loadPlannedOutletCodes();
  const updated = current.includes(outletCode)
    ? current.filter((c) => c !== outletCode)
    : [...current, outletCode];
  safeWrite(PLAN_KEY, updated);
  return updated;
}
