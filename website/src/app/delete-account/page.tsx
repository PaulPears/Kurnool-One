'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Phone,
} from 'lucide-react';
import { db } from '@/config/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '@/context/AuthContext';

export default function DeleteAccountPage() {
  const { user, logout } = useAuth();
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [accountType, setAccountType] = useState<'citizen' | 'business' | 'professional'>('citizen');
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [instantDeleted, setInstantDeleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleInstantDelete = async () => {
    if (!user || loading) return;
    if (
      !window.confirm(
        'Are you absolutely sure? This will permanently erase your Kurnool One account, listings, offers, and profile immediately.'
      )
    ) {
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const idToken = await user.getIdToken(true);
      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ targetUid: user.uid }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Could not delete account right now.');
      }
      await logout();
      setInstantDeleted(true);
      setSubmitted(true);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not process immediate deletion. Please submit the form below or email kurnoolone1@gmail.com.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const cleanId = phoneOrEmail.trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanId);
    const digits = cleanId.replace(/\D/g, '');
    const isPhone = digits.length >= 10 && digits.length <= 12;

    if (!isEmail && !isPhone) {
      setErrorMsg('Please enter a valid 10-digit mobile number or registered email address.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      await addDoc(collection(db, 'deletion_requests'), {
        identifier: cleanId.slice(0, 160),
        accountType,
        reason: reason.trim().slice(0, 500) || 'User requested account erasure via web portal',
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
    } catch (err) {
      console.error('Failed to submit deletion request:', err);
      setErrorMsg(
        'Could not submit your request right now. Please check your connection and try again, or email kurnoolone1@gmail.com directly.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 py-12 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Kurnool One Home</span>
        </Link>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-10 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Delete Account &amp; Associated Data
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Kurnool One (Operated by <strong className="text-slate-700">Virtual Net Hub • Proprietor: M Paul Pears</strong> • Udyam Reg: UDYAM-AP-07-0117005)
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed space-y-2">
            <p className="font-bold flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
              <span>What happens when your account is deleted?</span>
            </p>
            <ul className="list-disc pl-5 space-y-1 text-amber-800">
              <li>Your profile name, registered phone number, email, push notification tokens, citizen inquiry history, and uploaded listings (businesses, professional profiles, offers, Local Market listings, To-Let posts) are permanently erased.</li>
              <li><strong>Immediate erasure:</strong> Signed-in users using the in-app option or the signed-in button below have their Firebase Auth credentials and personal data purged immediately.</li>
              <li><strong>Unauthenticated web requests:</strong> Requests submitted via the form below undergo ownership verification and are permanently purged within <strong>7–30 days</strong> under the DPDP Act 2023.</li>
              <li><strong>Statutory retention exception:</strong> Digital listing payment invoices (if applicable) are retained solely as required by Indian tax and accounting laws.</li>
            </ul>
          </div>

          {submitted ? (
            <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-emerald-900">
                {instantDeleted ? 'Account Permanently Deleted' : 'Deletion Request Received'}
              </h3>
              <p className="text-xs text-emerald-800 leading-relaxed max-w-md mx-auto">
                {instantDeleted ? (
                  'Your Kurnool One account, Firebase authentication credentials, and personal data have been permanently erased.'
                ) : (
                  <>
                    We have logged your account deletion request for{' '}
                    <strong className="font-mono">{phoneOrEmail}</strong>. Our team will verify ownership and permanently purge your account and linked data within <strong>7–30 days</strong> in compliance with the DPDP Act 2023.
                  </>
                )}
              </p>
              <div className="pt-2">
                <Link
                  href="/"
                  className="inline-block py-2.5 px-6 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 transition"
                >
                  Return to Homepage
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {user ? (
                <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 space-y-3">
                  <div className="text-xs text-rose-900">
                    <p className="font-black text-sm">Signed in as {user.email || user.displayName}</p>
                    <p className="mt-1 text-rose-800">
                      Since your identity is verified, you can permanently erase your entire Kurnool One account and all associated data right now without waiting.
                    </p>
                  </div>
                  {errorMsg && (
                    <div className="p-3 rounded-xl bg-white border border-rose-200 text-xs text-rose-700 font-semibold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleInstantDelete}
                    disabled={loading}
                    className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm transition disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? 'Erasing Account...' : 'Permanently Delete My Signed-In Account Now'}
                  </button>
                </div>
              ) : (
                <>
                  <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-blue-900">
                      <p className="font-bold">Want instant deletion right now?</p>
                      <p className="text-blue-800 mt-0.5">Sign in to verify ownership and erase your account immediately.</p>
                    </div>
                    <Link
                      href="/login?returnUrl=/delete-account"
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs text-center transition whitespace-nowrap shrink-0"
                    >
                      Sign In for Instant Deletion
                    </Link>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {errorMsg && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{errorMsg}</span>
                      </div>
                    )}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                    Account Type
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['citizen', 'business', 'professional'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setAccountType(t)}
                        className={`py-2 px-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold border capitalize transition whitespace-nowrap ${
                          accountType === t
                            ? 'bg-rose-50 border-rose-300 text-rose-800 shadow-sm'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                    Registered Mobile Number or Email Address *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      maxLength={160}
                      placeholder="+91 98765 43210 or user@example.com"
                      value={phoneOrEmail}
                      onChange={(e) => setPhoneOrEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                    Reason for Deletion (Optional)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    placeholder="Tell us why you want to delete your Kurnool One account..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-md transition active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Submitting Deletion Request...' : 'Submit Verification & Erasure Request'}
                </button>
                  </form>
                </>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>In-App Option: Profile &gt; Settings &gt; Delete Account &amp; Erase All Data</span>
            <Link href="/privacy" className="text-blue-600 font-semibold hover:underline whitespace-nowrap">
              Read Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
