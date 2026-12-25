import React from 'react';
import {
  LayoutDashboard,
  Store,
  History,
  PlayCircle,
  UserCheck,
  Building2
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'outlets', label: 'Outlets', icon: Store },
  { id: 'history', label: 'Visit History', icon: History }
];

export default function AppLayout({
  activeView,
  onNavigate,
  bdms,
  selectedBdmCode,
  onChangeBdm,
  hasActiveDraft,
  draftOutletName,
  savedVisitsCount,
  children
}) {
  const isVisitFlow = ['start_visit', 'checklist', 'outcome'].includes(activeView);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight text-navy-900">Intersect</div>
            <div className="text-[11px] font-medium text-slate-500">BDM Field Visit System</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeView === id || (id === 'outlets' && activeView === 'outlet_details');
            return (
              <button
                key={id}
                onClick={() => onNavigate(id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {label}
                </span>
                {id === 'history' && savedVisitsCount > 0 && (
                  <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                    {savedVisitsCount}
                  </span>
                )}
              </button>
            );
          })}

          {hasActiveDraft && (
            <button
              onClick={() => onNavigate('resume_draft')}
              className={`mt-4 flex w-full items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left text-xs transition ${
                isVisitFlow
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100'
              }`}
            >
              <PlayCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="min-w-0">
                <div className="font-semibold">Resume Active Visit</div>
                <div className="truncate text-[11px] opacity-80">{draftOutletName || 'In progress'}</div>
              </div>
            </button>
          )}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <label
            htmlFor="desktop-bdm-select"
            className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500"
          >
            <UserCheck className="h-3.5 w-3.5" />
            Active BDM View
          </label>
          <select
            id="desktop-bdm-select"
            value={selectedBdmCode}
            onChange={(e) => onChangeBdm(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-900 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
          >
            <option value="ALL">All Territories (12 BDMs)</option>
            {bdms.map((b) => (
              <option key={b.bdmCode} value={b.bdmCode}>
                {b.name} — {b.territory}
              </option>
            ))}
          </select>
          <p className="mt-2 text-[10px] leading-snug text-slate-400">
            Data loaded from 4 supplied CSVs via PapaParse. New visits persist in LocalStorage.
          </p>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-white">
            <Building2 className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold text-navy-900">Intersect BDM</span>
        </div>
        <select
          aria-label="Select BDM"
          value={selectedBdmCode}
          onChange={(e) => onChangeBdm(e.target.value)}
          className="max-w-[180px] rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-medium text-slate-800"
        >
          <option value="ALL">All Territories</option>
          {bdms.map((b) => (
            <option key={b.bdmCode} value={b.bdmCode}>
              {b.name} ({b.territory})
            </option>
          ))}
        </select>
      </header>

      {/* Main Content */}
      <div className="lg:pl-64">
        <main className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white lg:hidden">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeView === id || (id === 'outlets' && activeView === 'outlet_details');
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
                active ? 'text-brand-700' : 'text-slate-500'
              }`}
            >
              <Icon className="h-4.5 w-4.5" />
              <span>{label}</span>
            </button>
          );
        })}
        {hasActiveDraft && (
          <button
            onClick={() => onNavigate('resume_draft')}
            className="flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-semibold text-amber-700"
          >
            <PlayCircle className="h-4.5 w-4.5" />
            <span>Resume</span>
          </button>
        )}
      </nav>
    </div>
  );
}
