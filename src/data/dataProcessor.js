import Papa from 'papaparse';
import bdmsUrl from '../../data/bdms.csv?url';
import outletsUrl from '../../data/outlets.csv?url';
import billingUrl from '../../data/billing-monthly.csv?url';
import visitsUrl from '../../data/visit-log.csv?url';
import { haversineMeters, formatMonthLabel } from '../utils/formatters.js';

const TOWN_ALIASES = {
  madras: 'Chennai',
  chennai: 'Chennai',
  mdu: 'Madurai',
  madurai: 'Madurai',
  cbe: 'Coimbatore',
  coimbatore: 'Coimbatore',
  tanjore: 'Thanjavur',
  thanjavur: 'Thanjavur',
  nellai: 'Tirunelveli',
  tirunelveli: 'Tirunelveli',
  tiruchirappalli: 'Trichy',
  trichy: 'Trichy',
  tiruppur: 'Tirupur',
  tirupur: 'Tirupur',
  karur: 'Karur',
  vellore: 'Vellore',
  erode: 'Erode',
  salem: 'Salem',
  dindigul: 'Dindigul'
};

export function normalizeTown(raw) {
  const clean = String(raw || '').trim();
  if (!clean) return 'Unknown';
  return TOWN_ALIASES[clean.toLowerCase()] || clean;
}

export function normalizeStatusText(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return 'Blank';
  if (s === 'active') return 'Active';
  if (s === 'dormant') return 'Dormant';
  if (s === 'hold') return 'Hold';
  if (s === 'inactive') return 'Inactive';
  return String(raw).trim();
}

export function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits || digits === '0' || digits.length < 10) return null;
  return digits.slice(-10);
}

export function normalizeCreditDays(raw) {
  const s = String(raw || '').trim();
  if (!s) return { label: 'Not specified', days: null };
  if (/^cod$/i.test(s) || s === '0') return { label: 'COD (0 days)', days: 0 };
  const m = s.match(/\d+/);
  if (m) return { label: `${m[0]} days`, days: Number(m[0]) };
  return { label: s, days: null };
}

export function normalizePurpose(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return 'Not specified';
  if (s.includes('routine')) return 'Routine visit';
  if (s.includes('follow')) return 'Follow up';
  if (s === 'order') return 'Order';
  if (s === 'collection') return 'Collection';
  if (s === 'complaint') return 'Complaint';
  if (s.includes('stock')) return 'Stock check';
  if (s.includes('onboard')) return 'New onboarding';
  return String(raw).trim();
}

export function parseFlexibleDate(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dmy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return null;
}

function normalizeNameForDup(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/-\s*branch/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function parseCsvUrl(url) {
  return new Promise((resolve, reject) => {
    Papa.parse(url, {
      download: true,
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors && results.errors.length > 0 && !results.data.length) {
          reject(new Error(results.errors[0].message));
        } else {
          resolve(results.data);
        }
      },
      error: (err) => reject(err)
    });
  });
}

/**
 * Classifies an outlet using the 6 supplied billing months (2026-02 to 2026-07).
 * Documented rule:
 *  - 'active': billed in latest month (2026-07) and not sharply declining
 *  - 'declining': billed in 2026-07 (or 2026-06) AND recent 3m units < 65% of early 3m units
 *  - 'missed_latest': billed in May or Jun 2026, zero in Jul 2026
 *  - 'dormant': billed in Feb–Apr 2026, zero in May–Jul 2026 (no recent billing)
 *  - 'no_billing': zero units/value across all 6 supplied months
 */
function classifyBilling(monthlySeries) {
  const values = monthlySeries.map((m) => m.value);
  const units = monthlySeries.map((m) => m.units);
  const totalValue = values.reduce((a, b) => a + b, 0);
  const totalUnits = units.reduce((a, b) => a + b, 0);
  const early3Units = units[0] + units[1] + units[2]; // Feb–Apr
  const recent3Units = units[3] + units[4] + units[5]; // May–Jul
  const prevValue = values[4]; // Jun
  const latestValue = values[5]; // Jul
  const prevUnits = units[4];
  const latestUnits = units[5];
  const billedMonthsCount = units.filter((u) => u > 0).length;

  let momPct = null;
  if (prevValue > 0) {
    momPct = Math.round(((latestValue - prevValue) / prevValue) * 100);
  } else if (latestValue > 0) {
    momPct = 100;
  }

  let billingStatus = 'no_billing';
  let billingStatusLabel = 'No Billing (6m)';
  let needsFollowUp = false;
  const insights = [];

  if (totalUnits === 0) {
    billingStatus = 'no_billing';
    billingStatusLabel = 'No Billing (6m)';
    needsFollowUp = false;
    insights.push('No billing rows recorded between Feb 2026 and Jul 2026. Confirm whether this shop still carries iPhones before prioritizing repeated visits.');
  } else if (recent3Units === 0 && early3Units > 0) {
    billingStatus = 'dormant';
    billingStatusLabel = 'No Recent Billing';
    needsFollowUp = true;
    insights.push(`Stopped billing after Apr 2026 (${early3Units} units in Feb–Apr, 0 in May–Jul). High-priority reactivation check — do not assume permanently closed.`);
  } else if (latestUnits === 0 && (units[3] > 0 || units[4] > 0)) {
    billingStatus = 'missed_latest';
    billingStatusLabel = 'Missed Jul';
    needsFollowUp = true;
    insights.push(`Billed in May/Jun 2026 but had zero billing in Jul 2026. Follow up on stock, credit terms, or pending payment.`);
  } else if (early3Units > 0 && recent3Units < early3Units * 0.65) {
    billingStatus = 'declining';
    billingStatusLabel = 'Declining';
    needsFollowUp = true;
    const dropPct = Math.round(((early3Units - recent3Units) / early3Units) * 100);
    insights.push(`Declining trend: unit volume fell ${dropPct}% from ${early3Units}u (Feb–Apr) to ${recent3Units}u (May–Jul).`);
  } else {
    billingStatus = 'active';
    billingStatusLabel = 'Active';
    if (early3Units === 0 || recent3Units > early3Units * 1.25) {
      insights.push(`Growing demand: ${totalUnits} units over 6 months (${latestUnits}u in Jul 2026).`);
    } else {
      insights.push(`Steady active counter: billed in ${billedMonthsCount} of 6 months (${latestUnits}u in Jul 2026).`);
    }
  }

  if (momPct != null && latestValue > 0 && prevValue > 0) {
    if (momPct <= -25) {
      insights.push(`Month-over-month drop of ${Math.abs(momPct)}% from Jun to Jul 2026.`);
    } else if (momPct >= 25) {
      insights.push(`Month-over-month jump of +${momPct}% from Jun to Jul 2026.`);
    }
  }

  return {
    billingStatus,
    billingStatusLabel,
    isBillingActive: billingStatus === 'active' || billingStatus === 'declining',
    needsFollowUp,
    totalValue,
    totalUnits,
    early3Units,
    recent3Units,
    prevValue,
    prevUnits,
    latestValue,
    latestUnits,
    momPct,
    billedMonthsCount,
    insights
  };
}

export async function loadAndProcessAllData() {
  const [rawBdms, rawOutlets, rawBilling, rawVisits] = await Promise.all([
    parseCsvUrl(bdmsUrl),
    parseCsvUrl(outletsUrl),
    parseCsvUrl(billingUrl),
    parseCsvUrl(visitsUrl)
  ]);

  // 1. BDMs
  const bdms = rawBdms.map((r) => ({
    bdmCode: String(r['BDM Code'] || '').trim(),
    name: String(r['Name'] || '').trim(),
    territory: normalizeTown(r['Territory']),
    territoryRaw: String(r['Territory'] || '').trim(),
    phoneRaw: String(r['Phone'] || '').trim(),
    phone: normalizePhone(r['Phone']),
    joined: String(r['Joined'] || '').trim()
  }));

  const bdmByCode = new Map(bdms.map((b) => [b.bdmCode, b]));
  const bdmByTerritory = new Map(bdms.map((b) => [b.territory.toLowerCase(), b]));

  // 2. Billing months & map by Outlet Code
  const allMonths = [...new Set(rawBilling.map((r) => String(r['Month'] || '').trim()).filter(Boolean))].sort();
  const billingByOutlet = new Map();
  let duplicateBillingRows = 0;

  for (const r of rawBilling) {
    const oc = String(r['Outlet Code'] || '').trim();
    const month = String(r['Month'] || '').trim();
    if (!oc || !month) continue;
    const units = Number(r['Units']) || 0;
    const value = Number(r['Value']) || 0;
    if (!billingByOutlet.has(oc)) billingByOutlet.set(oc, new Map());
    const mMap = billingByOutlet.get(oc);
    if (mMap.has(month)) {
      duplicateBillingRows++;
      const prev = mMap.get(month);
      mMap.set(month, { units: prev.units + units, value: prev.value + value });
    } else {
      mMap.set(month, { units, value });
    }
  }

  // 3. Imported visit log (read-only historical records)
  const importedVisits = rawVisits.map((r) => {
    const dateIso = parseFlexibleDate(r['Visit Date']);
    const checkIn = String(r['Check In'] || '').trim();
    const durationRaw = String(r['Duration (mins)'] || '').trim();
    const durationMins = durationRaw !== '' && !Number.isNaN(Number(durationRaw)) ? Number(durationRaw) : null;
    const bdmCode = String(r['BDM Code'] || '').trim();
    const outletCode = String(r['Outlet Code'] || '').trim();
    return {
      source: 'imported',
      visitId: String(r['Visit ID'] || '').trim(),
      bdmCode,
      bdmName: String(r['BDM Name'] || '').trim() || bdmByCode.get(bdmCode)?.name || bdmCode,
      outletCode,
      outletNameRaw: String(r['Outlet Name'] || '').trim(),
      visitDateRaw: String(r['Visit Date'] || '').trim(),
      visitDate: dateIso,
      checkIn: checkIn || null,
      durationMins,
      purposeRaw: String(r['Purpose'] || '').trim(),
      purpose: normalizePurpose(r['Purpose']),
      remarks: String(r['Remarks'] || '').trim()
    };
  });

  // Group imported visits by outlet (sorted newest first)
  const visitsByOutlet = new Map();
  for (const v of importedVisits) {
    if (!visitsByOutlet.has(v.outletCode)) visitsByOutlet.set(v.outletCode, []);
    visitsByOutlet.get(v.outletCode).push(v);
  }
  for (const list of visitsByOutlet.values()) {
    list.sort((a, b) => {
      const da = a.visitDate || '';
      const db = b.visitDate || '';
      if (db !== da) return db.localeCompare(da);
      return (b.checkIn || '').localeCompare(a.checkIn || '');
    });
  }

  // 4. Outlets (preserve raw values + normalized fields + derived BDM from town -> territory)
  const outlets = rawOutlets.map((r) => {
    const outletCode = String(r['Outlet Code'] || '').trim();
    const rawName = String(r['Outlet Name'] || '').trim();
    const town = normalizeTown(r['Town']);
    const assignedBdm = bdmByTerritory.get(town.toLowerCase()) || null;
    const latRaw = String(r['Latitude'] || '').trim();
    const lonRaw = String(r['Longitude'] || '').trim();
    const lat = latRaw !== '' && !Number.isNaN(Number(latRaw)) ? Number(latRaw) : null;
    const lon = lonRaw !== '' && !Number.isNaN(Number(lonRaw)) ? Number(lonRaw) : null;
    const credit = normalizeCreditDays(r['Credit Days']);
    const mMap = billingByOutlet.get(outletCode) || new Map();
    const monthlySeries = allMonths.map((month) => ({
      month,
      label: formatMonthLabel(month),
      units: mMap.get(month)?.units || 0,
      value: mMap.get(month)?.value || 0
    }));
    const billing = classifyBilling(monthlySeries);
    const outletVisits = visitsByOutlet.get(outletCode) || [];
    const lastVisit = outletVisits[0] || null;
    const masterStatus = normalizeStatusText(r['Status']);
    const statusMismatch = billing.latestUnits > 0 && masterStatus !== 'Active';

    return {
      outletCode,
      outletName: rawName || `Unnamed Outlet (${outletCode})`,
      outletNameRaw: rawName,
      isNameMissing: !rawName,
      outletType: String(r['Type'] || '').trim() || 'General Trade',
      town,
      townRaw: String(r['Town'] || '').trim(),
      ownerName: String(r['Owner Name'] || '').trim() || 'Not specified',
      phoneRaw: String(r['Phone'] || '').trim(),
      phone: normalizePhone(r['Phone']),
      onboardedRaw: String(r['Onboarded'] || '').trim(),
      onboardedDate: parseFlexibleDate(r['Onboarded']),
      creditLabel: credit.label,
      creditDays: credit.days,
      lat,
      lon,
      hasGps: lat != null && lon != null,
      addressNote: 'Street address not supplied in outlets.csv',
      masterStatus,
      masterStatusRaw: String(r['Status'] || '').trim(),
      statusMismatch,
      assignedBdmCode: assignedBdm?.bdmCode || '',
      assignedBdmName: assignedBdm?.name || 'Unassigned',
      assignedBdmTerritory: assignedBdm?.territory || '',
      monthlySeries,
      billing,
      importedVisitCount: outletVisits.length,
      lastImportedVisit: lastVisit,
      crossTerritoryVisitCount: assignedBdm
        ? outletVisits.filter((v) => v.bdmCode && v.bdmCode !== assignedBdm.bdmCode).length
        : 0,
      nearbyOutlets: [],
      possibleDuplicates: []
    };
  });

  // 5. Detect nearby outlets (<= 250m) & possible duplicates (honest shared-building GPS check!)
  let duplicatePairCount = 0;
  const byTown = new Map();
  for (const o of outlets) {
    if (!byTown.has(o.town)) byTown.set(o.town, []);
    byTown.get(o.town).push(o);
  }
  for (const list of byTown.values()) {
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        const dist =
          a.hasGps && b.hasGps ? Math.round(haversineMeters(a.lat, a.lon, b.lat, b.lon) * 10) / 10 : null;
        if (dist != null && dist <= 250) {
          a.nearbyOutlets.push({ outletCode: b.outletCode, outletName: b.outletName, distanceMeters: dist });
          b.nearbyOutlets.push({ outletCode: a.outletCode, outletName: a.outletName, distanceMeters: dist });
        }
        const sameName =
          !a.isNameMissing &&
          !b.isNameMissing &&
          normalizeNameForDup(a.outletNameRaw) === normalizeNameForDup(b.outletNameRaw);
        const sameOwner = a.ownerName.toLowerCase() === b.ownerName.toLowerCase();
        const sameCoords = dist != null && dist < 1;
        if ((sameName && sameOwner) || (sameCoords && sameOwner)) {
          duplicatePairCount++;
          const reason = sameCoords ? 'Exact same GPS & owner' : 'Same name & owner';
          a.possibleDuplicates.push({ outletCode: b.outletCode, outletName: b.outletName, reason, distanceMeters: dist });
          b.possibleDuplicates.push({ outletCode: a.outletCode, outletName: a.outletName, reason, distanceMeters: dist });
        }
      }
    }
  }
  for (const o of outlets) {
    o.nearbyOutlets.sort((x, y) => x.distanceMeters - y.distanceMeters);
  }

  // Monthly aggregate trend across all outlets
  const monthlyTotals = allMonths.map((month, idx) => {
    let activeOutlets = 0;
    let totalUnits = 0;
    let totalValue = 0;
    for (const o of outlets) {
      const pt = o.monthlySeries[idx];
      if (pt.units > 0) activeOutlets++;
      totalUnits += pt.units;
      totalValue += pt.value;
    }
    return { month, label: formatMonthLabel(month), activeOutlets, totalUnits, totalValue };
  });

  // Data quality summary (strictly factual counts from CSVs)
  const dataQuality = {
    totalOutlets: outlets.length,
    totalBdms: bdms.length,
    totalBillingRows: rawBilling.length,
    duplicateBillingRows,
    totalImportedVisits: importedVisits.length,
    billingMonths: allMonths,
    latestMonth: allMonths[allMonths.length - 1] || '2026-07',
    missingOutletNames: outlets.filter((o) => o.isNameMissing).length,
    missingGpsCount: outlets.filter((o) => !o.hasGps).length,
    missingPhoneCount: outlets.filter((o) => !o.phone).length,
    statusMismatchCount: outlets.filter((o) => o.statusMismatch).length,
    duplicatePairCount,
    sharedWallOutletCount: outlets.filter((o) => o.nearbyOutlets.length > 0).length,
    blankMasterStatusCount: outlets.filter((o) => o.masterStatus === 'Blank').length
  };

  return {
    bdms,
    outlets,
    outletByCode: new Map(outlets.map((o) => [o.outletCode, o])),
    bdmByCode,
    importedVisits,
    visitsByOutlet,
    monthlyTotals,
    dataQuality
  };
}
