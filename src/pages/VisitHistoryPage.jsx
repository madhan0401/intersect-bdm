import React, { useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  Clock,
  X,
  ChevronLeft,
  ChevronRight,
  FileText
} from 'lucide-react';
import {
  formatDateTime,
  formatTimeOnly,
  formatShortDate,
  formatDuration,
  formatINR
} from '../utils/formatters.js';

const PAGE_SIZE = 40;

export default function VisitHistoryPage({
  data,
  savedVisits,
  onOpenOutlet
}) {
  const [tab, setTab] = useState('saved'); // 'saved' | 'imported'
  const [search, setSearch] = useState('');
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [page, setPage] = useState(1);

  const filteredSaved = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return savedVisits;
    return savedVisits.filter(
      (v) =>
        (v.outletName || '').toLowerCase().includes(q) ||
        (v.outletCode || '').toLowerCase().includes(q) ||
        (v.bdmName || '').toLowerCase().includes(q) ||
        (v.outcome?.summary || '').toLowerCase().includes(q)
    );
  }, [savedVisits, search]);

  const filteredImported = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = !q
      ? data.importedVisits
      : data.importedVisits.filter(
          (v) =>
            (v.outletNameRaw || '').toLowerCase().includes(q) ||
            (v.outletCode || '').toLowerCase().includes(q) ||
            (v.bdmName || '').toLowerCase().includes(q) ||
            (v.purpose || '').toLowerCase().includes(q) ||
            (v.remarks || '').toLowerCase().includes(q)
        );
    return [...list].sort((a, b) => (b.visitDate || '').localeCompare(a.visitDate || ''));
  }, [data.importedVisits, search]);

  const totalPages = Math.max(1, Math.ceil(filteredImported.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const importedPageItems = filteredImported.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">Visit History</h1>
        <p className="mt-1 text-sm text-slate-600">
          App-created visits (persisted in LocalStorage) are strictly separated from read-only
          imported records from <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs ring-1 ring-slate-200">visit-log.csv</code>.
        </p>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-full border border-slate-200 bg-white p-1 shadow-sm">
          <button
            onClick={() => {
              setTab('saved');
              setPage(1);
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition sm:text-sm ${
              tab === 'saved' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            App-Saved Visits ({savedVisits.length})
          </button>
          <button
            onClick={() => {
              setTab('imported');
              setPage(1);
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition sm:text-sm ${
              tab === 'imported' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Imported Log ({data.importedVisits.length.toLocaleString()})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search outlet, BDM, or notes…"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </div>
      </div>

      {/* Saved App Visits */}
      {tab === 'saved' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
          {filteredSaved.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              {savedVisits.length === 0
                ? 'No visits completed yet in this app. Open an outlet and click START VISIT to create your first persistent record.'
                : 'No saved visits match your search.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredSaved.map((v) => (
                <button
                  key={v.visitId}
                  onClick={() => setSelectedVisit(v)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left transition hover:bg-slate-50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">{v.outletName}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                        {v.outletCode}
                      </span>
                      <span className="rounded-full border border-brand-200 bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                        App Record
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs text-slate-500">
                      <span>BDM: {v.bdmName}</span>
                      <span>
                        <Clock className="mr-1 inline h-3 w-3" />
                        {formatShortDate(v.startTime)} · {formatTimeOnly(v.startTime)}–
                        {formatTimeOnly(v.completedAt)} ({formatDuration(v.startTime, v.completedAt)})
                      </span>
                      <span>
                        <MapPin className="mr-1 inline h-3 w-3" />
                        {v.gps?.status === 'captured' ? 'GPS Captured' : 'GPS Not Captured'}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-700">{v.outcome?.summary}</p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1 text-xs">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700 border border-emerald-200">
                      {v.outcome?.orderStatus}
                    </span>
                    <span className="text-slate-500">{v.outcome?.paymentStatus}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Read-Only Imported Visit Log */}
      {tab === 'imported' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Visit ID</th>
                  <th className="px-3 py-3">Date / Time</th>
                  <th className="px-3 py-3">Outlet</th>
                  <th className="px-3 py-3">BDM</th>
                  <th className="px-3 py-3">Duration</th>
                  <th className="px-3 py-3">Purpose</th>
                  <th className="px-4 py-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {importedPageItems.map((v) => (
                  <tr
                    key={v.visitId}
                    onClick={() => onOpenOutlet(v.outletCode)}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td className="px-4 py-2.5 font-mono text-slate-500">{v.visitId}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-slate-800">
                      {formatShortDate(v.visitDate)} · {v.checkIn || '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-slate-900">
                        {v.outletNameRaw || data.outletByCode.get(v.outletCode)?.outletName || v.outletCode}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">{v.outletCode}</div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{v.bdmName}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-600">
                      {v.durationMins != null ? `${v.durationMins}m` : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-slate-700">{v.purpose}</td>
                    <td className="max-w-xs truncate px-4 py-2.5 text-slate-500">
                      {v.remarks || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
            <span>
              Page <strong>{safePage}</strong> of <strong>{totalPages}</strong> (
              {filteredImported.length.toLocaleString()} read-only records)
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
      )}

      {/* Visit Detail Modal */}
      {selectedVisit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]">
          <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-brand-600" />
                  <span className="font-mono text-xs text-slate-500">{selectedVisit.visitId}</span>
                </div>
                <h2 className="mt-1 text-lg font-bold text-navy-900">{selectedVisit.outletName}</h2>
                <p className="text-xs text-slate-500">
                  {selectedVisit.outletCode} · BDM: {selectedVisit.bdmName}
                </p>
              </div>
              <button
                onClick={() => setSelectedVisit(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-sm">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-slate-50 p-3">
                  <div className="text-slate-500">Start → End</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900">
                    {formatDateTime(selectedVisit.startTime)}
                  </div>
                  <div className="font-mono text-slate-600">
                    Ended: {formatTimeOnly(selectedVisit.completedAt)} (
                    {formatDuration(selectedVisit.startTime, selectedVisit.completedAt)})
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <div className="text-slate-500">GPS Information</div>
                  {selectedVisit.gps?.status === 'captured' ? (
                    <>
                      <div className="mt-0.5 font-mono font-semibold text-emerald-700">
                        {selectedVisit.gps.lat.toFixed(5)}, {selectedVisit.gps.lon.toFixed(5)}
                      </div>
                      <div className="text-slate-600">
                        Accuracy: ±{selectedVisit.gps.accuracy ?? '?'}m
                      </div>
                    </>
                  ) : (
                    <div className="mt-0.5 font-medium text-rose-700">
                      Not captured ({selectedVisit.gps?.status || 'skipped'})
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-3.5 text-xs space-y-2">
                <div className="font-semibold uppercase tracking-wide text-slate-500">
                  Business Outcome
                </div>
                <p className="text-sm text-slate-800">{selectedVisit.outcome?.summary}</p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <span className="text-slate-500">Payment:</span>{' '}
                    <strong>{selectedVisit.outcome?.paymentStatus}</strong>
                    {selectedVisit.outcome?.paymentAmount
                      ? ` (${formatINR(selectedVisit.outcome.paymentAmount)})`
                      : ''}
                  </div>
                  <div>
                    <span className="text-slate-500">Order:</span>{' '}
                    <strong>{selectedVisit.outcome?.orderStatus}</strong>
                    {selectedVisit.outcome?.orderAmount
                      ? ` (${formatINR(selectedVisit.outcome.orderAmount)})`
                      : ''}
                  </div>
                </div>
                {selectedVisit.outcome?.problems && (
                  <div>
                    <span className="text-slate-500">Problems:</span> {selectedVisit.outcome.problems}
                  </div>
                )}
                <div>
                  <span className="text-slate-500">Agreed Action:</span>{' '}
                  <strong>{selectedVisit.outcome?.agreedActions}</strong>
                </div>
                {selectedVisit.outcome?.nextFollowUpDate && (
                  <div>
                    <span className="text-slate-500">Next Follow-Up:</span>{' '}
                    {formatShortDate(selectedVisit.outcome.nextFollowUpDate)}
                  </div>
                )}
              </div>

              {selectedVisit.checklistItems?.length > 0 && (
                <div className="rounded-lg border border-slate-200 p-3.5 text-xs space-y-2">
                  <div className="font-semibold uppercase tracking-wide text-slate-500">
                    Checklist Answers ({selectedVisit.checklistItems.length})
                  </div>
                  <ul className="space-y-1.5">
                    {selectedVisit.checklistItems.map((item) => (
                      <li key={item.id} className="rounded bg-slate-50 px-2.5 py-1.5">
                        <div className="text-slate-500">{item.question}</div>
                        <div className="font-semibold text-slate-900">{item.answer || '—'}</div>
                      </li>
                    ))}
                  </ul>
                  {selectedVisit.checklistNotes && (
                    <div className="pt-1 text-slate-600">
                      Notes: <em>{selectedVisit.checklistNotes}</em>
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
                Verification status: <strong>GPS Only (MVP)</strong> — QR code / owner confirmation
                fields reserved for future shared-wall disambiguation.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
