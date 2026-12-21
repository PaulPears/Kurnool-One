import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

function initAdminApp() {
  if (getApps().length > 0) {
    return getApps()[0];
  }
  const saJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (saJson) {
    try {
      return initializeApp({
        credential: cert(JSON.parse(saJson)),
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'kurnool-kaburlu',
      });
    } catch (err) {
      console.warn('Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY, falling back to ADC:', err);
    }
  }
  // On Firebase Hosting / Cloud Run (kurnool-kaburlu), Application Default Credentials work automatically
  return initializeApp({
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'kurnool-kaburlu',
  });
}

export function getAdminDb() {
  const app = initAdminApp();
  return getFirestore(app);
}

export function getAdminAuth() {
  const app = initAdminApp();
  return getAuth(app);
}

export { FieldValue };

/**
 * Option A — Tiered Partner Commission Model:
 * - Business Standard (₹399 / 6mo): ₹100 initial, ₹50 renewal
 * - Business Featured (₹999 / 1yr): ₹250 initial, ₹150 renewal
 * - Pro Standard (₹199 / 6mo): ₹50 initial, ₹25 renewal
 * - Pro Elite (₹499 / 1yr): ₹150 initial, ₹75 renewal
 */
export function calculatePartnerCommission(
  entityType: 'business' | 'professional',
  planId: string,
  isRenewal: boolean
): number {
  const normalized = (planId || '').toLowerCase();
  const isStandard =
    normalized === 'biz_standard' ||
    normalized === 'biz_monthly' ||
    normalized === 'biz_half_yearly' ||
    normalized === 'pro_standard' ||
    normalized === 'pro_monthly' ||
    normalized === 'pro_half_yearly' ||
    normalized === 'standard' ||
    normalized === 'verified' ||
    normalized === 'half_yearly' ||
    normalized === 'monthly';

  if (entityType === 'business') {
    return isRenewal ? (isStandard ? 50 : 150) : (isStandard ? 100 : 250);
  }
  return isRenewal ? (isStandard ? 25 : 75) : (isStandard ? 50 : 150);
}
