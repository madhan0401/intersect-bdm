import React from 'react';
import { Check } from 'lucide-react';

const STEPS = [
  { id: 'start_visit', label: 'Start & GPS' },
  { id: 'checklist', label: 'Checklist (≤5)' },
  { id: 'outcome', label: 'Visit Outcome' }
];

export default function VisitProgress({ currentStep }) {
  const currentIdx = STEPS.findIndex((s) => s.id === currentStep);
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-card">
      {STEPS.map((step, idx) => {
        const done = idx < currentIdx;
        const active = idx === currentIdx;
        return (
          <React.Fragment key={step.id}>
            <div className="flex items-center gap-2">
              <div
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  done
                    ? 'bg-emerald-600 text-white'
                    : active
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
              </div>
              <span
                className={`text-xs font-medium ${
                  active ? 'text-navy-900 font-semibold' : done ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                {step.label}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div className={`h-px flex-1 ${idx < currentIdx ? 'bg-emerald-400' : 'bg-slate-200'}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
