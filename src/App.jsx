import React, { useState } from 'react';
import { Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAppData } from './hooks/useAppData.js';
import AppLayout from './layouts/AppLayout.jsx';
import HomePage from './pages/HomePage.jsx';
import BeatPlanPage from './pages/BeatPlanPage.jsx';
import OutletListPage from './pages/OutletListPage.jsx';
import OutletDetailsPage from './pages/OutletDetailsPage.jsx';
import StartVisitPage from './pages/StartVisitPage.jsx';
import ChecklistPage from './pages/ChecklistPage.jsx';
import VisitOutcomePage from './pages/VisitOutcomePage.jsx';
import VisitHistoryPage from './pages/VisitHistoryPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';
import { getChecklistForOutletType } from './utils/checklists.js';
import {
  loadSavedVisits,
  saveCompletedVisit,
  loadActiveDraft,
  saveActiveDraft,
  clearActiveDraft,
  loadPlannedOutletCodes,
  togglePlannedOutletCode
} from './utils/storage.js';

export default function App() {
  const { data, loading, error } = useAppData();

  const [view, setView] = useState('beat_plan'); // Clean Beat Plan landing matching reference
  const [selectedBdmCode, setSelectedBdmCode] = useState('BDM002'); // Default Madurai BDM
  const [selectedOutletCode, setSelectedOutletCode] = useState(null);
  const [savedVisits, setSavedVisits] = useState(() => loadSavedVisits());
  const [plannedCodes, setPlannedCodes] = useState(() => loadPlannedOutletCodes());
  const [draft, setDraft] = useState(() => loadActiveDraft());
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [toast, setToast] = useState(null);

  const showToast = (message, tone = 'success') => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 3200);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#EEF4FA] px-4 text-center">
        <Loader2 className="h-9 w-9 animate-spin text-brand-600" />
        <p className="mt-3 text-sm font-bold text-slate-800">
          Loading Intersect Field Visit Workspace…
        </p>
        <p className="mt-1 text-xs text-slate-500">
          outlets.csv · billing-monthly.csv · visit-log.csv · bdms.csv
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#EEF4FA] p-6">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-card">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
          <h1 className="mt-3 text-base font-bold text-slate-900">Failed to load datasets</h1>
          <p className="mt-1 text-sm text-slate-600">{error || 'Unknown parsing error.'}</p>
        </div>
      </div>
    );
  }

  const handleOpenOutlet = (code) => {
    setSelectedOutletCode(code);
    setView('outlet_details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTogglePlan = (code) => {
    const updated = togglePlannedOutletCode(code);
    setPlannedCodes(updated);
    showToast(
      updated.includes(code)
        ? `Added ${code} to today’s Beat Plan.`
        : `Removed ${code} from today’s Beat Plan.`
    );
  };

  const handleStartVisit = (outletCode) => {
    const outlet = data.outletByCode.get(outletCode);
    if (!outlet) return;
    const defaultBdm =
      data.bdmByCode.get(outlet.assignedBdmCode) ||
      data.bdmByCode.get(selectedBdmCode) ||
      data.bdms[0];

    const newDraft = {
      visitId: `APP-${Date.now()}-${outlet.outletCode}`,
      submissionKey: `${outlet.outletCode}_${Date.now()}`,
      step: 'start_visit',
      outletCode: outlet.outletCode,
      outletName: outlet.outletName,
      outletType: outlet.outletType,
      bdmCode: defaultBdm.bdmCode,
      bdmName: defaultBdm.name,
      startTime: new Date().toISOString(),
      gps: {
        status: 'idle',
        error: null,
        lat: null,
        lon: null,
        accuracy: null,
        capturedAt: null,
        distanceFromPinMeters: null
      },
      checklistAnswers: {},
      checklistNotes: '',
      outcome: {
        summary: '',
        paymentStatus: '',
        paymentAmount: '',
        orderStatus: '',
        orderAmount: '',
        problems: '',
        agreedActions: '',
        nextFollowUpDate: ''
      }
    };
    setDraft(newDraft);
    saveActiveDraft(newDraft);
    setSelectedOutletCode(outletCode);
    setView('start_visit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateDraft = (patch) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      saveActiveDraft(next);
      return next;
    });
  };

  const handleSaveProgress = () => {
    if (draft) {
      saveActiveDraft({ ...draft, step: view });
      showToast('Visit draft saved locally.');
    }
  };

  const handleCompleteVisit = () => {
    if (!draft) return;
    const outlet = data.outletByCode.get(draft.outletCode);
    const questions = getChecklistForOutletType(outlet?.outletType || draft.outletType);
    const completedRecord = {
      source: 'app',
      visitId: draft.visitId,
      submissionKey: draft.submissionKey,
      outletCode: draft.outletCode,
      outletName: draft.outletName,
      outletType: draft.outletType,
      bdmCode: draft.bdmCode,
      bdmName: draft.bdmName,
      startTime: draft.startTime,
      completedAt: new Date().toISOString(),
      gps: draft.gps,
      verificationMethod: 'gps_only_mvp',
      qrVerification: null,
      ownerConfirmation: null,
      checklistItems: questions.map((q) => ({
        id: q.id,
        question: q.question,
        answer: draft.checklistAnswers?.[q.id] || ''
      })),
      checklistNotes: draft.checklistNotes || '',
      outcome: draft.outcome
    };

    const res = saveCompletedVisit(completedRecord);
    if (res.duplicate) {
      showToast('Duplicate visit submission prevented.', 'error');
      return;
    }

    setSavedVisits(res.visits);
    clearActiveDraft();
    setDraft(null);
    setView('beat_plan');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Visit saved & synced locally for ${completedRecord.outletName}.`);
  };

  const handleNavigate = (target) => {
    if (target === 'resume_draft' && draft) {
      setSelectedOutletCode(draft.outletCode);
      setView(draft.step || 'start_visit');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setView(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleShiftDate = (days) => {
    setSelectedDate((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() + days);
      return next;
    });
  };

  const handleSyncNow = () => {
    setSavedVisits(loadSavedVisits());
    setPlannedCodes(loadPlannedOutletCodes());
    showToast(
      `Local cache refreshed at ${new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit'
      })} (${savedVisits.length} visit${savedVisits.length === 1 ? '' : 's'} cached)`
    );
  };

  const activeOutlet = selectedOutletCode ? data.outletByCode.get(selectedOutletCode) : null;
  const draftOutlet = draft ? data.outletByCode.get(draft.outletCode) : null;

  return (
    <AppLayout
      activeView={view}
      onNavigate={handleNavigate}
      bdms={data.bdms}
      selectedBdmCode={selectedBdmCode}
      onChangeBdm={setSelectedBdmCode}
      hasActiveDraft={Boolean(draft)}
      draftOutletName={draft?.outletName}
      savedVisitsCount={savedVisits.length}
      onSyncNow={handleSyncNow}
      selectedDate={selectedDate}
      onShiftDate={handleShiftDate}
      gpsAvailable={typeof navigator !== 'undefined' && 'geolocation' in navigator}
    >
      {view === 'home' && (
        <HomePage
          data={data}
          selectedBdmCode={selectedBdmCode}
          savedVisits={savedVisits}
          plannedCodes={plannedCodes}
          onNavigate={handleNavigate}
          onOpenOutlet={handleOpenOutlet}
          onStartVisit={handleStartVisit}
        />
      )}

      {view === 'beat_plan' && (
        <BeatPlanPage
          data={data}
          selectedBdmCode={selectedBdmCode}
          savedVisits={savedVisits}
          plannedCodes={plannedCodes}
          draft={draft}
          onTogglePlan={handleTogglePlan}
          onOpenOutlet={handleOpenOutlet}
          onStartVisit={handleStartVisit}
          onGoToOutlets={() => handleNavigate('outlets')}
          onGoToReports={() => handleNavigate('reports')}
          onGoToHistory={() => handleNavigate('history')}
        />
      )}

      {view === 'outlets' && (
        <OutletListPage
          data={data}
          selectedBdmCode={selectedBdmCode}
          plannedCodes={plannedCodes}
          onTogglePlan={handleTogglePlan}
          onOpenOutlet={handleOpenOutlet}
        />
      )}

      {view === 'outlet_details' && (
        <OutletDetailsPage
          outlet={activeOutlet}
          data={data}
          savedVisits={savedVisits}
          isPlanned={activeOutlet ? plannedCodes.includes(activeOutlet.outletCode) : false}
          onTogglePlan={handleTogglePlan}
          onBack={() => handleNavigate('outlets')}
          onStartVisit={handleStartVisit}
          onOpenOutlet={handleOpenOutlet}
        />
      )}

      {view === 'reports' && (
        <ReportsPage
          data={data}
          selectedBdmCode={selectedBdmCode}
          savedVisits={savedVisits}
          onNavigate={handleNavigate}
        />
      )}

      {view === 'start_visit' && (
        <StartVisitPage
          outlet={draftOutlet}
          draft={draft}
          bdmList={data.bdms}
          onUpdateDraft={handleUpdateDraft}
          onCancelDraft={() => handleNavigate('beat_plan')}
          onSaveProgress={handleSaveProgress}
          onContinue={() => {
            handleUpdateDraft({ step: 'checklist' });
            setView('checklist');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {view === 'checklist' && (
        <ChecklistPage
          outlet={draftOutlet}
          draft={draft}
          onUpdateDraft={handleUpdateDraft}
          onBack={() => {
            handleUpdateDraft({ step: 'start_visit' });
            setView('start_visit');
          }}
          onSaveProgress={handleSaveProgress}
          onContinue={() => {
            handleUpdateDraft({ step: 'outcome' });
            setView('outcome');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {view === 'outcome' && (
        <VisitOutcomePage
          outlet={draftOutlet}
          draft={draft}
          onUpdateDraft={handleUpdateDraft}
          onBack={() => {
            handleUpdateDraft({ step: 'checklist' });
            setView('checklist');
          }}
          onSaveProgress={handleSaveProgress}
          onCompleteVisit={handleCompleteVisit}
        />
      )}

      {view === 'history' && (
        <VisitHistoryPage
          data={data}
          savedVisits={savedVisits}
          onOpenOutlet={handleOpenOutlet}
        />
      )}

      {toast && (
        <div
          className={`fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-xl md:bottom-6 ${
            toast.tone === 'error' ? 'bg-rose-700' : 'bg-navy-900'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          )}
          {toast.message}
        </div>
      )}
    </AppLayout>
  );
}
