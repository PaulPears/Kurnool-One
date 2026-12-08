'use client';

import type { User } from 'firebase/auth';

declare global {
  interface Window {
    Razorpay: any;
  }
}

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export interface UpgradeCheckoutParams {
  user: User;
  planId: 'biz_standard' | 'biz_premium' | 'pro_standard' | 'pro_elite';
  entityType: 'business' | 'professional';
  entityId: string;
  entityName: string;
  phone?: string;
  email?: string;
  onSuccess: () => void;
  onError: (message: string) => void;
  onDismiss?: () => void;
}

export async function launchWebRazorpayUpgrade(params: UpgradeCheckoutParams): Promise<void> {
  const { user, planId, entityType, entityId, entityName, phone, email, onSuccess, onError, onDismiss } = params;

  try {
    const loaded = await loadRazorpayCheckoutScript();
    if (!loaded) {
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

    const orderData = await orderRes.json();
    if (!orderRes.ok || !orderData.success || !orderData.orderId || !orderData.keyId) {
      onError(orderData.error || 'Could not initialize payment order. Please try again.');
      return;
    }

    const rzp = new window.Razorpay({
      key: orderData.keyId,
      amount: orderData.amount,
      currency: 'INR',
      name: 'Virtual Net Hub (Kurnool One)',
      image: 'https://kurnoolone.com/logo.png',
      description: orderData.planName || 'Kurnool One Listing Plan',
      order_id: orderData.orderId,
      prefill: {
        name: entityName,
        email: email || user.email || '',
        contact: phone || '',
      },
      theme: { color: entityType === 'business' ? '#2563EB' : '#0D9488' },
      modal: {
        ondismiss: () => {
          if (onDismiss) onDismiss();
          else onError('');
        },
      },
      handler: async (response: {
        razorpay_payment_id: string;
        razorpay_order_id: string;
        razorpay_signature: string;
      }) => {
        try {
          const freshToken = await user.getIdToken();
          const verifyRes = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${freshToken}`,
            },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              businessId: entityType === 'business' ? entityId : '',
              professionalId: entityType === 'professional' ? entityId : '',
              planId,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok || !verifyData.success) {
            onError(verifyData.error || 'Payment verification failed. Contact support with your payment ID.');
            return;
          }
          onSuccess();
        } catch (vErr: any) {
          onError(vErr?.message || 'Error verifying payment.');
        }
      },
    });

    rzp.on('payment.failed', (resp: any) => {
      onError(resp?.error?.description || 'Payment failed. Please try again.');
    });

    rzp.open();
  } catch (err: any) {
    onError(err?.message || 'Unable to launch secure checkout.');
  }
}
