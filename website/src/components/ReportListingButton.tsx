'use client';

import React, { useState } from 'react';
import { Flag, X, CheckCircle2, Loader2 } from 'lucide-react';
import { submitContentReport } from '@/services/directoryService';
import { useAuth } from '@/context/AuthContext';

interface ReportListingButtonProps {
  targetId: string;
  targetTitle: string;
  reportType: 'business' | 'professional';
  label?: string;
}

const REPORT_REASONS = [
  'Inappropriate or offensive content',
  'Fake profile or fraudulent listing',
  'Wrong contact number or closed business',
  'Expired deal or refused offer discount',
  'Spam, copyright or impersonation',
  'Other violation',
];

export default function ReportListingButton({
  targetId,
  targetTitle,
  reportType,
  label,
}: ReportListingButtonProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const ok = await submitContentReport({
        targetId,
        targetTitle,
        reportType,
        reason: selectedReason,
        details: details.trim(),
        reporterUid: user?.uid || 'guest',
        reporterPhone: user?.phoneNumber || '',
      });
      if (ok) {
        setSubmitted(true);
        setDetails('');
        setTimeout(() => {
          setSubmitted(false);
          setOpen(false);
        }, 1800);
      } else {
        setError('Could not submit report. Please try again.');
      }
    } catch {
      setError('Failed to submit report. Please check your connection.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="flex justify-center pt-1">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700 hover:underline py-2 px-3 rounded-xl transition cursor-pointer"
        >
          <Flag className="w-3.5 h-3.5" />
          <span>
            {label ||
              (reportType === 'business'
                ? 'Report incorrect details or issue with this business'
                : 'Report profile or conduct issue with this professional')}
          </span>
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                  <Flag className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Report Content</h3>
                  <p className="text-xs text-slate-500 truncate max-w-[230px]">{targetTitle}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close report dialog"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submitted ? (
              <div className="py-8 text-center space-y-2">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <p className="text-base font-black text-slate-900">Report Submitted</p>
                <p className="text-xs text-slate-600">
                  Thank you. Our moderation team will review this within 24 hours to keep Kurnool safe.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Select Reason
                  </label>
                  <div className="space-y-1.5">
                    {REPORT_REASONS.map((reason) => {
                      const active = selectedReason === reason;
                      return (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => setSelectedReason(reason)}
                          className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2.5 transition cursor-pointer ${
                            active
                              ? 'bg-red-50 border-red-300 text-red-900'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              active ? 'border-red-600' : 'border-slate-300'
                            }`}
                          >
                            {active && <span className="w-2 h-2 rounded-full bg-red-600" />}
                          </span>
                          <span>{reason}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                    Additional Details (Optional)
                  </label>
                  <textarea
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    rows={3}
                    maxLength={500}
                    placeholder="Share any helpful context for our moderation team..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-400"
                  />
                </div>

                {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Submit Report</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
