'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

function CheckoutReturnContent() {
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const orderId = searchParams.get('order_id') || searchParams.get('orderId') || '';

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [errorMsg, setErrorMsg] = useState('');
  const [dashboardPath, setDashboardPath] = useState('/profile');
  const [expiresAt, setExpiresAt] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!orderId) {
      setStatus('error');
      setErrorMsg('No payment order reference found in this link.');
      return;
    }
    if (!user) {
      window.location.href = `/login?returnUrl=${encodeURIComponent(`/checkout?order_id=${orderId}`)}`;
      return;
    }

    let cancelled = false;
    const verifyOrder = async () => {
      try {
        const idToken = await user.getIdToken();
        const res = await fetch('/api/payments/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ orderId }),
        });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok || !data?.success) {
          setStatus('error');
          setErrorMsg(data?.error || 'Payment could not be confirmed yet. If amount was debited, it will auto-activate within 15 minutes.');
          return;
        }
        setExpiresAt(data.expiresAt || '');
        if (data.professionalId) setDashboardPath('/professional/dashboard');
        else if (data.businessId) setDashboardPath('/business/dashboard');
        setStatus('success');
      } catch {
        if (!cancelled) {
          setStatus('error');
          setErrorMsg('Network error while verifying payment. Please refresh this page.');
        }
      }
    };

    verifyOrder();
    return () => {
      cancelled = true;
    };
  }, [authLoading, orderId, user]);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-8 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100">
          {status === 'verifying' ? (
            <Loader2 className="w-8 h-8 animate-spin" />
          ) : status === 'success' ? (
            <CheckCircle2 className="w-9 h-9 text-emerald-600" />
          ) : (
            <AlertCircle className="w-9 h-9 text-rose-600" />
          )}
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-black text-slate-900">
            {status === 'verifying'
              ? 'Verifying Your Payment...'
              : status === 'success'
              ? 'Listing Plan Activated!'
              : 'Payment Verification Pending'}
          </h1>
          {orderId && (
            <p className="text-xs text-slate-500 font-mono">Order ID: {orderId}</p>
          )}
        </div>

        {status === 'success' && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1">
            <p className="font-bold">Thank you! Your Kurnool One listing plan is now active.</p>
            {expiresAt && <p>Valid until: <strong>{expiresAt}</strong></p>}
          </div>
        )}

        {status === 'error' && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            {errorMsg}
          </div>
        )}

        <div className="space-y-2.5 pt-2">
          <Link
            href={dashboardPath}
            className="block w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition"
          >
            Go to My Dashboard
          </Link>
          <Link
            href="/"
            className="block w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition"
          >
            Back to Kurnool One Home
          </Link>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-medium">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>256-bit SSL Encrypted • Secure Online Payment</span>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-100">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <CheckoutReturnContent />
    </Suspense>
  );
}
