import React, { useState } from 'react';
import { ArrowLeft, Save, CheckCircle2 } from 'lucide-react';
import VisitProgress from '../components/VisitProgress.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';

export default function VisitOutcomePage({
  outlet,
  draft,
  onUpdateDraft,
  onBack,
  onSaveProgress,
  onCompleteVisit
}) {
  const [errors, setErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!outlet || !draft) return null;

  const outcome = draft.outcome || {
    summary: '',
    paymentStatus: '',
    paymentAmount: '',
    orderStatus: '',
    orderAmount: '',
    problems: '',
    agreedActions: '',
    nextFollowUpDate: ''
  };

  const setField = (key, val) => {
    setErrors((prev) => ({ ...prev, [key]: '' }));
    onUpdateDraft({
      outcome: { ...outcome, [key]: val }
    });
  };

  const validate = () => {
    const e = {};
    if (!outcome.summary.trim() || outcome.summary.trim().length < 5) {
      e.summary = 'Please enter a brief business discussion summary (at least 5 characters).';
    }
    if (!outcome.paymentStatus) {
      e.paymentStatus = 'Select a payment status.';
    }
    if (
      ['Collected', 'Partially Collected'].includes(outcome.paymentStatus) &&
      (!outcome.paymentAmount || Number(outcome.paymentAmount) <= 0)
    ) {
      e.paymentAmount = 'Enter a valid collected amount (> 0).';
    }
    if (!outcome.orderStatus) {
      e.orderStatus = 'Select an order status.';
    }
    if (
      outcome.orderStatus === 'Order Placed' &&
      (!outcome.orderAmount || Number(outcome.orderAmount) <= 0)
    ) {
      e.orderAmount = 'Enter a valid order amount (> 0).';
    }
    if (!outcome.agreedActions.trim()) {
      e.agreedActions = 'Record the agreed next action.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleReviewSubmit = (ev) => {
    ev.preventDefault();
    if (validate()) {
      setConfirmOpen(true);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Checklist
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

      <VisitProgress currentStep="outcome" />

      <form
        onSubmit={handleReviewSubmit}
        className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-card space-y-5"
      >
        <div>
          <h1 className="text-xl font-bold text-navy-900">Visit Outcome</h1>
          <p className="mt-1 text-xs text-slate-500">
            {outlet.outletName} ({outlet.outletCode}) · Record the discussion and commit to the next
            action.
          </p>
        </div>

        {/* Summary */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-800">
            Business Discussion Summary <span className="text-rose-600">*</span>
          </label>
          <textarea
            rows={3}
            value={outcome.summary}
            onChange={(e) => setField('summary', e.target.value)}
            placeholder="What did you review with the owner? Mention last month’s performance and key takeaways."
            className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-100 ${
              errors.summary ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 focus:border-brand-600'
            }`}
          />
          {errors.summary && <p className="mt-1 text-xs text-rose-600">{errors.summary}</p>}
        </div>

        {/* Payment */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-800">
              Payment Status <span className="text-rose-600">*</span>
            </label>
            <select
              value={outcome.paymentStatus}
              onChange={(e) => setField('paymentStatus', e.target.value)}
              className={`w-full rounded-lg border px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-100 ${
                errors.paymentStatus ? 'border-rose-400' : 'border-slate-200 focus:border-brand-600'
              }`}
            >
              <option value="">Select payment status…</option>
              <option value="No Dues Pending">No Dues Pending</option>
              <option value="Collected">Collected</option>
              <option value="Partially Collected">Partially Collected</option>
              <option value="Pending / Promised">Pending / Promised</option>
              <option value="Not Discussed">Not Discussed</option>
            </select>
            {errors.paymentStatus && (
              <p className="mt-1 text-xs text-rose-600">{errors.paymentStatus}</p>
            )}
          </div>

          {['Collected', 'Partially Collected'].includes(outcome.paymentStatus) && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-800">
                Payment Amount Collected (₹) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                min="1"
                value={outcome.paymentAmount}
                onChange={(e) => setField('paymentAmount', e.target.value)}
                placeholder="e.g. 125000"
                className={`w-full rounded-lg border px-3 py-2.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-100 ${
                  errors.paymentAmount ? 'border-rose-400' : 'border-slate-200 focus:border-brand-600'
                }`}
              />
              {errors.paymentAmount && (
                <p className="mt-1 text-xs text-rose-600">{errors.paymentAmount}</p>
              )}
            </div>
          )}
        </div>

        {/* Order */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-800">
              Order Status <span className="text-rose-600">*</span>
            </label>
            <select
              value={outcome.orderStatus}
              onChange={(e) => setField('orderStatus', e.target.value)}
              className={`w-full rounded-lg border px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-100 ${
                errors.orderStatus ? 'border-rose-400' : 'border-slate-200 focus:border-brand-600'
              }`}
            >
              <option value="">Select order status…</option>
              <option value="Order Placed">Order Placed</option>
              <option value="Will Order Later">Will Order Later</option>
              <option value="No Order">No Order</option>
              <option value="Shop Closed">Shop Closed</option>
              <option value="Owner Unavailable">Owner Unavailable</option>
            </select>
            {errors.orderStatus && (
              <p className="mt-1 text-xs text-rose-600">{errors.orderStatus}</p>
            )}
          </div>

          {outcome.orderStatus === 'Order Placed' && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-800">
                Order Amount (₹) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                min="1"
                value={outcome.orderAmount}
                onChange={(e) => setField('orderAmount', e.target.value)}
                placeholder="e.g. 420000"
                className={`w-full rounded-lg border px-3 py-2.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-100 ${
                  errors.orderAmount ? 'border-rose-400' : 'border-slate-200 focus:border-brand-600'
                }`}
              />
              {errors.orderAmount && (
                <p className="mt-1 text-xs text-rose-600">{errors.orderAmount}</p>
              )}
            </div>
          )}
        </div>

        {/* Problems & Agreed Actions */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-800">
            Problems Identified (optional)
          </label>
          <input
            type="text"
            value={outcome.problems}
            onChange={(e) => setField('problems', e.target.value)}
            placeholder="e.g. Margin gap vs competitor, pending demo stand, credit limit"
            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-800">
            Agreed Actions <span className="text-rose-600">*</span>
          </label>
          <textarea
            rows={2}
            value={outcome.agreedActions}
            onChange={(e) => setField('agreedActions', e.target.value)}
            placeholder="What will Intersect or the outlet do next?"
            className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-100 ${
              errors.agreedActions ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 focus:border-brand-600'
            }`}
          />
          {errors.agreedActions && (
            <p className="mt-1 text-xs text-rose-600">{errors.agreedActions}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-800">
            Next Follow-Up Date (optional)
          </label>
          <input
            type="date"
            value={outcome.nextFollowUpDate}
            onChange={(e) => setField('nextFollowUpDate', e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100 sm:w-64"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Back
            </button>
            <button
              type="button"
              onClick={onSaveProgress}
              className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Save Progress
            </button>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-600"
          >
            <CheckCircle2 className="h-4 w-4" />
            Complete Visit
          </button>
        </div>
      </form>

      <ConfirmModal
        open={confirmOpen}
        title="Complete & Save Visit?"
        message={`This will permanently save your visit to ${outlet.outletName} (${outlet.outletCode}) in LocalStorage and close the active session. Imported visit-log.csv records remain untouched.`}
        confirmLabel="Yes, Complete Visit"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          onCompleteVisit();
        }}
      />
    </div>
  );
}
