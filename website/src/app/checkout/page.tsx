'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ShieldCheck, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

declare global {
  interface Window {
    Razorpay: any;
  }
}

function CheckoutRunner() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId') || '';
  const keyId = searchParams.get('keyId') || '';
  const amount = searchParams.get('amount') || '';
  const planName = searchParams.get('planName') || 'Kurnool One Plan';
  const entityName = searchParams.get('entityName') || 'Kurnool One';
  const phone = searchParams.get('phone') || '';
  const email = searchParams.get('email') || '';
  const rawRedirectUrl = (searchParams.get('redirectUrl') || '').trim();
  const redirectUrl = /^kurnoolone:\/\/[a-zA-Z0-9_/-]+$/.test(rawRedirectUrl)
    ? rawRedirectUrl
    : 'kurnoolone://payment-callback';

  const [status, setStatus] = useState<'loading' | 'opened' | 'success' | 'cancelled' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  const launchRazorpay = () => {
    if (!orderId || !keyId || !amount) {
      setStatus('error');
      setErrorMsg('Missing required Razorpay checkout parameters.');
      return;
    }

    if (typeof window === 'undefined' || !window.Razorpay) {
      setStatus('error');
      setErrorMsg('Razorpay SDK failed to load. Please check your internet connection.');
      return;
    }

    try {
      const options = {
        key: keyId,
        amount: Number(amount),
        currency: 'INR',
        name: 'Kurnool One',
        image: 'https://kurnoolone.com/logo.png',
        description: `${planName} - ${entityName}`,
        order_id: orderId,
        prefill: {
          name: entityName,
          email: email || undefined,
          contact: phone || undefined,
        },
        theme: {
          color: '#2563EB',
        },
        handler: function (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) {
          setStatus('success');
          const sep = redirectUrl.includes('?') ? '&' : '?';
          const callbackUrl =
            `${redirectUrl}${sep}status=success` +
            `&razorpay_payment_id=${encodeURIComponent(response.razorpay_payment_id)}` +
            `&razorpay_order_id=${encodeURIComponent(response.razorpay_order_id)}` +
            `&razorpay_signature=${encodeURIComponent(response.razorpay_signature)}`;
          window.location.href = callbackUrl;
        },
        modal: {
          ondismiss: function () {
            setStatus('cancelled');
            const sep = redirectUrl.includes('?') ? '&' : '?';
            window.location.href = `${redirectUrl}${sep}status=cancelled`;
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (resp: any) {
        setStatus('error');
        setErrorMsg(resp?.error?.description || 'Payment failed. Please try again.');
      });
      setStatus('opened');
      rzp.open();
    } catch (err: any) {
      setStatus('error');
      setErrorMsg(err?.message || 'Unable to open Razorpay checkout.');
    }
  };

  useEffect(() => {
    if (!orderId || !keyId || !amount) {
      setStatus('error');
      setErrorMsg('Invalid checkout link. Please restart payment from the Kurnool One app.');
      return;
    }

    if (typeof window !== 'undefined' && window.Razorpay) {
      launchRazorpay();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => launchRazorpay();
    script.onerror = () => {
      setStatus('error');
      setErrorMsg('Could not load Razorpay gateway. Check your internet connection.');
    };
    document.body.appendChild(script);
    return () => {
      if (script.parentNode) script.parentNode.removeChild(script);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId, keyId, amount]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-5">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-xl max-w-md w-full p-7 text-center space-y-5">
        <div className="flex flex-col items-center gap-2">
          <img src="/logo.png" alt="Kurnool One" className="w-12 h-12 rounded-2xl object-contain shadow-sm" />
        </div>
        <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
          {status === 'loading' || status === 'opened' ? (
            <Loader2 className="w-7 h-7 animate-spin" />
          ) : status === 'success' ? (
            <CheckCircle2 className="w-7 h-7 text-emerald-600" />
          ) : (
            <AlertCircle className="w-7 h-7 text-amber-600" />
          )}
        </div>

        <div>
          <h1 className="text-xl font-black text-slate-900">
            {status === 'success'
              ? 'Payment Successful!'
              : status === 'cancelled'
              ? 'Payment Cancelled'
              : status === 'error'
              ? 'Checkout Error'
              : 'Kurnool One Secure Checkout'}
          </h1>
          <p className="text-sm text-slate-500 mt-1.5">
            {status === 'success'
              ? 'Returning you to the Kurnool One app...'
              : status === 'cancelled'
              ? 'No amount was charged. You can retry or return to the app.'
              : status === 'error'
              ? errorMsg
              : `${planName} • ₹${Number(amount || 0) / 100}`}
          </p>
        </div>

        {(status === 'opened' || status === 'cancelled' || status === 'error') && (
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={launchRazorpay}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition"
            >
              {status === 'opened' ? 'Open Payment Window Again' : 'Retry Payment'}
            </button>
            <a
              href={`${redirectUrl}${redirectUrl.includes('?') ? '&' : '?'}status=cancelled`}
              className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition"
            >
              Return to Kurnool One App
            </a>
          </div>
        )}

        <div className="pt-3 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>256-bit SSL Encrypted • Secure Online Payment</span>
        </div>
      </div>
    </div>
  );
}

export default function MobileCheckoutBridgePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <CheckoutRunner />
    </Suspense>
  );
}
