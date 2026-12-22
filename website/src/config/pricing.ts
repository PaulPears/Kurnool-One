/**
 * Centralized Kurnool One Pricing & Google Play SKU Configuration
 * Single source of truth for Website (Cashfree) and Android In-App (Google Play Billing) plans.
 *
 * - Website Cashfree prices: ₹199 / ₹399 / ₹499 / ₹999 (one-time, non-recurring)
 * - Google Play In-App SKUs: grossed up ~20% under Google's 15% service fee tier
 *   so net realization matches Website Cashfree pricing (actual display price in-app
 *   is always read dynamically from Google Play Console).
 */
export interface PlanCatalogEntry {
  planId: 'biz_standard' | 'biz_premium' | 'pro_standard' | 'pro_premium';
  targetType: 'business' | 'professional';
  tier: 'standard' | 'featured';
  name: string;
  durationDays: number;
  durationLabel: string;
  webAmountInr: number;
  recommendedPlayAmountInr: number;
  googlePlayProductId: string;
  partnerInitialCommissionInr: number;
}

export const PLAN_CATALOG: Record<PlanCatalogEntry['planId'], PlanCatalogEntry> = {
  biz_standard: {
    planId: 'biz_standard',
    targetType: 'business',
    tier: 'standard',
    name: 'Kurnool One Business Listing — 6 months — ₹399',
    durationDays: 180,
    durationLabel: '6 Months',
    webAmountInr: 399,
    recommendedPlayAmountInr: 499,
    googlePlayProductId: 'biz_standard_6m',
    partnerInitialCommissionInr: 100,
  },
  biz_premium: {
    planId: 'biz_premium',
    targetType: 'business',
    tier: 'featured',
    name: 'Kurnool One Business Listing — 1 year — ₹999',
    durationDays: 365,
    durationLabel: '1 Year',
    webAmountInr: 999,
    recommendedPlayAmountInr: 1199,
    googlePlayProductId: 'biz_premium_1y',
    partnerInitialCommissionInr: 250,
  },
  pro_standard: {
    planId: 'pro_standard',
    targetType: 'professional',
    tier: 'standard',
    name: 'Kurnool One Professional Listing — 6 months — ₹199',
    durationDays: 180,
    durationLabel: '6 Months',
    webAmountInr: 199,
    recommendedPlayAmountInr: 249,
    googlePlayProductId: 'pro_standard_6m',
    partnerInitialCommissionInr: 50,
  },
  pro_premium: {
    planId: 'pro_premium',
    targetType: 'professional',
    tier: 'featured',
    name: 'Kurnool One Professional Listing — 1 year — ₹499',
    durationDays: 365,
    durationLabel: '1 Year',
    webAmountInr: 499,
    recommendedPlayAmountInr: 599,
    googlePlayProductId: 'pro_premium_1y',
    partnerInitialCommissionInr: 150,
  },
};

export const GOOGLE_PLAY_SKU_TO_PLAN: Record<string, PlanCatalogEntry> = {
  biz_standard_6m: PLAN_CATALOG.biz_standard,
  biz_premium_1y: PLAN_CATALOG.biz_premium,
  pro_standard_6m: PLAN_CATALOG.pro_standard,
  pro_premium_1y: PLAN_CATALOG.pro_premium,
};
