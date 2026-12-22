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
 * Tiered Partner Commission Model (Strictly One-Time Initial Onboarding Only; ₹0 on Renewals):
 * - Business Standard (₹399 / 6mo): ₹100 initial
 * - Business Featured (₹999 / 1yr): ₹250 initial
 * - Pro Standard (₹199 / 6mo): ₹50 initial
 * - Pro Elite (₹499 / 1yr): ₹150 initial
 */
export function calculatePartnerCommission(
  entityType: 'business' | 'professional',
  planId: string,
  isRenewal: boolean
): number {
  if (isRenewal) return 0;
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
    return isStandard ? 100 : 250;
  }
  return isStandard ? 50 : 150;
}
