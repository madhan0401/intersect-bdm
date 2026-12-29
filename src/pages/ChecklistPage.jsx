import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Save } from 'lucide-react';
import VisitProgress from '../components/VisitProgress.jsx';
import { getChecklistForOutletType } from '../utils/checklists.js';

export default function ChecklistPage({
  outlet,
  draft,
  onUpdateDraft,
  onBack,
  onContinue,
  onSaveProgress
}) {
  const [validationError, setValidationError] = useState('');

  if (!outlet || !draft) return null;

  const questions = getChecklistForOutletType(outlet.outletType);
  const answers = draft.checklistAnswers || {};

  const setAnswer = (questionId, value) => {
    setValidationError('');
    onUpdateDraft({
      checklistAnswers: { ...answers, [questionId]: value }
    });
  };

  const handleNext = (e) => {
    e.preventDefault();
    const missing = questions.filter((q) => q.required && !String(answers[q.id] || '').trim());
    if (missing.length > 0) {
      setValidationError(`Please answer: "${missing[0].question}"`);
      return;
    }
    onContinue();
  };

  const answeredCount = questions.filter((q) => String(answers[q.id] || '').trim()).length;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Start &amp; GPS
        </button>
        <button
          type="button"
          onClick={onSaveProgress}
          className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"
        >
          <Save className="h-3.5 w-3.5" />
          Save Progress
        </button>
      </div>

      <VisitProgress currentStep="checklist" />

      <form
        onSubmit={handleNext}
        className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-card space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-navy-900">Business Visit Checklist</h1>
            <p className="mt-1 text-xs text-slate-500">
              {outlet.outletName} · Tailored for <strong>{outlet.outletType}</strong> (max 5
              questions)
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
            {answeredCount}/{questions.length} answered
          </span>
        </div>

        <div className="space-y-4">
          {questions.map((q, idx) => {
            const val = answers[q.id] || '';
            return (
              <div
                key={q.id}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
              >
                <label className="block text-sm font-medium text-slate-900">
                  <span className="mr-1.5 font-mono text-xs text-brand-700">{idx + 1}.</span>
                  {q.question}
                  {q.required && <span className="ml-1 text-rose-600">*</span>}
                </label>

                {q.type === 'yesno' && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {['Yes', 'No'].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswer(q.id, opt)}
                        className={`rounded-lg border py-2.5 text-sm font-semibold transition ${
                          val === opt
                            ? 'border-brand-600 bg-brand-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                {q.type === 'select' && (
                  <select
                    value={val}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
                  >
                    <option value="">Select an option…</option>
                    {q.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                )}

                {q.type === 'date' && (
                  <input
                    type="date"
                    value={val}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
                  />
                )}

                {q.type === 'text' && (
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                    placeholder="Short answer…"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Optional brief notes */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600">
            Checklist notes (optional)
          </label>
          <textarea
            rows={2}
            value={draft.checklistNotes || ''}
            onChange={(e) => onUpdateDraft({ checklistNotes: e.target.value })}
            placeholder="Any extra context from the shop floor…"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </div>

        {validationError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {validationError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Back
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#0A6CE8] to-[#1E88FF] px-5 py-2.5 text-sm font-bold text-white shadow-pill hover:brightness-110"
          >
            Continue to Visit Outcome
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
