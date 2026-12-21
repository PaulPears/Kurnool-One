'use client';

import type { User } from 'firebase/auth';

declare global {
  interface Window {
    Cashfree?: (config: { mode: 'sandbox' | 'production' }) => {
      checkout: (options: {
        paymentSessionId: string;
        redirectTarget?: '_self' | '_blank' | '_top' | '_modal';
      }) => Promise<{
        error?: { message?: string };
        redirect?: boolean;
        paymentDetails?: { paymentMessage?: string };
      }>;
    };
  }
}

export function loadCashfreeSdk(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (typeof window.Cashfree === 'function') return resolve(true);
    const existing = document.querySelector('script[src="https://sdk.cashfree.com/js/v3/cashfree.js"]');
    if (existing) {
      if (existing.getAttribute('data-cf-failed') === 'true') {
        existing.remove();
      } else {
        existing.addEventListener('load', () => resolve(typeof window.Cashfree === 'function'));
        existing.addEventListener('error', () => {
          existing.setAttribute('data-cf-failed', 'true');
          resolve(false);
        });
        return;
      }
    }
    const script = document.createElement('script');
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    script.async = true;
    script.onload = () => resolve(typeof window.Cashfree === 'function');
    script.onerror = () => {
      script.setAttribute('data-cf-failed', 'true');
      resolve(false);
    };
    document.body.appendChild(script);
  });
}

export interface CashfreeCheckoutParams {
  user: User;
  planId: 'biz_standard' | 'biz_premium' | 'pro_standard' | 'pro_premium' | 'pro_elite';
  entityType: 'business' | 'professional';
  entityId: string;
  entityName: string;
  phone?: string;
  email?: string;
  onSuccess: (info?: { orderId?: string; expiresAt?: string; planName?: string; amount?: number }) => void;
  onError: (message: string) => void;
  onDismiss?: () => void;
}

export async function launchCashfreeCheckout(params: CashfreeCheckoutParams): Promise<void> {
  const { user, planId, entityType, entityId, entityName, phone, email, onSuccess, onError, onDismiss } = params;

  try {
    const loaded = await loadCashfreeSdk();
    if (!loaded || typeof window.Cashfree !== 'function') {
      onError('Could not load payment gateway. Please check your internet connection.');
      return;
    }

    const idToken = await user.getIdToken();
    const orderRes = await fetch('/api/payments/create-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        planId,
        businessId: entityType === 'business' ? entityId : '',
        professionalId: entityType === 'professional' ? entityId : '',
        businessName: entityName,
        phone: phone || '',
        email: email || user.email || '',
      }),
    });

    const orderData = await orderRes.json().catch(() => ({}));
    if (!orderRes.ok || !orderData.success || !orderData.orderId || !orderData.paymentSessionId) {
      onError(orderData.error || 'Could not initialize payment order. Please try again.');
      return;
    }

    const mode: 'sandbox' | 'production' = orderData.mode === 'production' ? 'production' : 'sandbox';
    const cashfree = window.Cashfree({ mode });

    const result = await cashfree.checkout({
      paymentSessionId: orderData.paymentSessionId,
      redirectTarget: '_modal',
    });

    if (result?.error) {
      const msg = result.error.message || '';
      if (msg.toLowerCase().includes('closed') || msg.toLowerCase().includes('cancel')) {
        if (onDismiss) onDismiss();
        else onError('');
      } else {
        onError(msg || 'Payment was not completed. Please try again.');
      }
      return;
    }

    // If modal returned paymentDetails (or closed after completion), verify authoritatively with backend
    const freshToken = await user.getIdToken();
    const verifyRes = await fetch('/api/payments/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freshToken}`,
      },
      body: JSON.stringify({
        orderId: orderData.orderId,
        businessId: entityType === 'business' ? entityId : '',
        professionalId: entityType === 'professional' ? entityId : '',
      }),
    });

    const verifyData = await verifyRes.json().catch(() => ({}));
    if (!verifyRes.ok || !verifyData.success) {
      if (verifyData?.orderStatus === 'ACTIVE') {
        // User closed modal before paying
        if (onDismiss) onDismiss();
        else onError('');
        return;
      }
      onError(verifyData.error || 'Payment verification failed. Contact support with your Order ID.');
      return;
    }

    onSuccess({
      orderId: orderData.orderId,
      expiresAt: verifyData.expiresAt,
      planName: orderData.planName,
      amount: orderData.amount,
    });
  } catch (err: any) {
    onError(err?.message || 'Unable to launch secure checkout.');
  }
}
