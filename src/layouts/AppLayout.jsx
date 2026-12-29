import React, { useEffect, useRef, useState } from 'react';
import {
  Home,
  Route,
  Store,
  ClipboardList,
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  MapPin,
  CloudOff,
  PlayCircle,
  Check,
  ChevronDown,
  Building2,
  UserCheck
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'beat_plan', label: 'Beat Plan', icon: Route },
  { id: 'outlets', label: 'Outlets', icon: Store },
  { id: 'history', label: 'Visits', icon: ClipboardList },
  { id: 'reports', label: 'Reports', icon: BarChart3 }
];

function getInitials(name) {
  if (!name) return 'AT';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatToolbarDate(date) {
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

export default function AppLayout({
  activeView,
  onNavigate,
  bdms,
  selectedBdmCode,
  onChangeBdm,
  hasActiveDraft,
  draftOutletName,
  savedVisitsCount,
  onSyncNow,
  selectedDate,
  onShiftDate,
  gpsAvailable = true,
  children
}) {
  const [bdmMenuOpen, setBdmMenuOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const dropdownRef = useRef(null);

  const isVisitFlow = ['start_visit', 'checklist', 'outcome'].includes(activeView);
  const activeBdm =
    selectedBdmCode !== 'ALL' ? bdms.find((b) => b.bdmCode === selectedBdmCode) : null;
  const initials = activeBdm ? getInitials(activeBdm.name) : 'AT';

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setBdmMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSyncClick = () => {
    setSyncing(true);
    if (onSyncNow) onSyncNow();
    setTimeout(() => setSyncing(false), 650);
  };

  const viewSubtitle = {
    home: 'FIELD INTELLIGENCE — OVERVIEW',
    beat_plan: 'BDM FIELD — BEAT PLAN',
    outlets: 'OUTLET DIRECTORY — TAMIL NADU',
    outlet_details: 'OUTLET PROFILE — ANALYTICS',
    history: 'VISIT LOG — APP & IMPORTED',
    reports: 'PERFORMANCE — REPORTS',
    start_visit: 'ACTIVE VISIT — GPS CHECK-IN',
    checklist: 'ACTIVE VISIT — CHECKLIST',
    outcome: 'ACTIVE VISIT — OUTCOME'
  }[activeView] || 'BDM FIELD — BEAT PLAN';

  const isNavActive = (id) => {
    if (id === activeView) return true;
    if (id === 'outlets' && activeView === 'outlet_details') return true;
    if (id === 'beat_plan' && isVisitFlow) return true;
    return false;
  };

  const isFullBleedBeat = activeView === 'beat_plan';

  return (
    <div className="flex min-h-screen flex-col bg-[#EEF4FA] text-slate-900">
      {/* Top Vibrant Blue Gradient Header */}
      <header className="app-header-gradient sticky top-0 z-40 shadow-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand Logo */}
          <button
            onClick={() => onNavigate('beat_plan')}
            className="flex shrink-0 items-center gap-3 text-left transition hover:opacity-95"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <div className="leading-tight">
              <div className="text-[17px] font-bold tracking-tight text-white">Intersect</div>
              <div className="hidden text-[10px] font-semibold uppercase tracking-[0.09em] text-blue-100/90 sm:block">
                {viewSubtitle}
              </div>
            </div>
          </button>

          {/* Desktop Pill Navigation Menu */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-2 md:flex"
          >
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = isNavActive(id);
              return (
                <button
                  key={id}
                  onClick={() => onNavigate(id)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold transition-all ${
                    active
                      ? 'bg-white/25 text-white ring-1 ring-white/50 shadow-sm backdrop-blur-md'
                      : 'bg-white/10 text-blue-50 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                  {id === 'history' && savedVisitsCount > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                        active ? 'bg-white text-brand-700' : 'bg-white/25 text-white'
                      }`}
                    >
                      {savedVisitsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Active BDM Avatar Switcher */}
          <div className="relative flex items-center gap-2.5" ref={dropdownRef}>
            {hasActiveDraft && !isVisitFlow && (
              <button
                onClick={() => onNavigate('resume_draft')}
                className="hidden items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-900 shadow-sm transition hover:bg-amber-300 lg:inline-flex"
              >
                <PlayCircle className="h-3.5 w-3.5" />
                Resume Visit
              </button>
            )}

            <button
              onClick={() => setBdmMenuOpen((o) => !o)}
              className="group flex items-center gap-2 rounded-full bg-white/10 p-1 pr-2.5 ring-1 ring-white/25 transition hover:bg-white/20"
              aria-haspopup="menu"
              aria-expanded={bdmMenuOpen}
              title="Switch active BDM / Territory"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-white ring-2 ring-white/80">
                {initials}
              </div>
              <div className="hidden text-left leading-tight xl:block">
                <div className="max-w-[110px] truncate text-xs font-semibold text-white">
                  {activeBdm ? activeBdm.name : 'All Territories'}
                </div>
                <div className="text-[10px] text-blue-100">
                  {activeBdm ? activeBdm.territory : '12 BDMs'}
                </div>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-blue-100 transition group-hover:text-white" />
            </button>

            {bdmMenuOpen && (
              <div className="absolute right-0 top-12 z-50 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <UserCheck className="h-3.5 w-3.5 text-brand-600" />
                    Active BDM Territory
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Filter Beat Plan, Home, and Outlets by BDM.
                  </p>
                </div>
                <div className="slim-scroll max-h-72 overflow-y-auto p-1.5">
                  <button
                    onClick={() => {
                      onChangeBdm('ALL');
                      setBdmMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                      selectedBdmCode === 'ALL'
                        ? 'bg-brand-50 font-semibold text-brand-700'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>
                      <span className="block font-semibold">All Territories</span>
                      <span className="text-[11px] text-slate-500">Combined view (12 BDMs)</span>
                    </span>
                    {selectedBdmCode === 'ALL' && <Check className="h-4 w-4 text-brand-600" />}
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  {bdms.map((b) => {
                    const active = selectedBdmCode === b.bdmCode;
                    return (
                      <button
                        key={b.bdmCode}
                        onClick={() => {
                          onChangeBdm(b.bdmCode);
                          setBdmMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                          active
                            ? 'bg-brand-50 font-semibold text-brand-700'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                            {getInitials(b.name)}
                          </span>
                          <span>
                            <span className="block font-semibold">{b.name}</span>
                            <span className="text-[11px] text-slate-500">
                              {b.territory} · {b.bdmCode}
                            </span>
                          </span>
                        </span>
                        {active && <Check className="h-4 w-4 text-brand-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Secondary White Status Toolbar (matching reference screenshot) */}
      <div className="border-b border-slate-200/90 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6">
          {/* Date Stepper */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onShiftDate && onShiftDate(-1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-navy-900"
              aria-label="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-1.5 text-xs font-bold text-slate-800 sm:text-[13px]">
              <Calendar className="h-3.5 w-3.5 text-rose-500" />
              <span>{formatToolbarDate(selectedDate)}</span>
            </div>
            <button
              type="button"
              onClick={() => onShiftDate && onShiftDate(1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-navy-900"
              aria-label="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Right Status Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-800">
              <CloudOff className="h-3.5 w-3.5 text-amber-600" />
              <span>
                Offline mode ready — {savedVisitsCount} visit{savedVisitsCount === 1 ? '' : 's'} cached
              </span>
            </div>

            <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 sm:inline-flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  gpsAvailable ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
              />
              <span>{gpsAvailable ? 'GPS Active' : 'GPS Unavailable'}</span>
            </div>

            <button
              type="button"
              onClick={handleSyncClick}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-white px-3.5 py-1.5 text-[11px] font-bold text-brand-700 shadow-sm transition hover:border-brand-400 hover:bg-brand-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Syncing…' : 'Sync Now'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main
        className={`mx-auto w-full flex-1 ${
          isFullBleedBeat
            ? 'max-w-[1440px] px-3 py-4 pb-24 sm:px-6 md:pb-8'
            : 'max-w-[1440px] px-4 py-6 pb-24 sm:px-6 md:pb-10'
        }`}
      >
        {hasActiveDraft && !isVisitFlow && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 shadow-sm lg:hidden">
            <span className="font-semibold">
              Active visit in progress: {draftOutletName || 'Draft'}
            </span>
            <button
              onClick={() => onNavigate('resume_draft')}
              className="rounded-full bg-amber-500 px-3 py-1 font-bold text-white"
            >
              Resume
            </button>
          </div>
        )}
        {children}
      </main>

      {/* Clean Footer matching reference image */}
      <footer className="hidden border-t border-slate-200/80 bg-white md:block">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-6 py-3 text-[11px] text-slate-500">
          <div className="flex items-center gap-4">
            <button onClick={() => onNavigate('home')} className="hover:text-brand-700">
              Help
            </button>
            <button onClick={() => onNavigate('reports')} className="hover:text-brand-700">
              Data Notes
            </button>
            <span className="inline-flex items-center gap-1 text-slate-400">
              <MapPin className="h-3 w-3" />
              CSV + LocalStorage
            </span>
            <span className="font-mono text-slate-400">v2.0.0</span>
          </div>
          <div>
            © 2026 <strong className="font-semibold text-brand-700">Intersect BDM Field Visit</strong>{' '}
            · Tamil Nadu Retail Network
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = isNavActive(id);
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold transition ${
                active ? 'text-brand-700' : 'text-slate-500'
              }`}
            >
              {active && (
                <span className="absolute top-0 h-0.5 w-8 rounded-b-full bg-brand-600" />
              )}
              <Icon className="h-4.5 w-4.5" />
              <span>{label}</span>
              {id === 'history' && savedVisitsCount > 0 && (
                <span className="absolute right-3 top-1.5 h-4 min-w-[16px] rounded-full bg-brand-600 px-1 text-[9px] font-bold leading-4 text-white">
                  {savedVisitsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
