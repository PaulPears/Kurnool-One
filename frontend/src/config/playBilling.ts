/**
 * Google Play In-App Billing SKU Configuration for Kurnool One (Android)
 *
 * IMPORTANT:
 * Keep PLAY_BILLING_ENABLED = false until all 4 One-Time Products exist and are active
 * in Google Play Console under the 15% Service Fee Tier, and GOOGLE_PLAY_SERVICE_ACCOUNT_KEY
 * is configured on kurnoolone.com.
 *
 * Actual display prices in the UI are always fetched live from Google Play Store via
 * react-native-iap getProducts() (never hardcode lower website prices in-app).
 */
export const PLAY_BILLING_ENABLED = false;

export const PLAY_BILLING_VERIFY_URL = 'https://kurnoolone.com/api/payments/google-play/verify';

export interface PlayBillingSkuConfig {
  sku: 'biz_standard_6m' | 'biz_premium_1y' | 'pro_standard_6m' | 'pro_premium_1y';
  planId: 'biz_standard' | 'biz_premium' | 'pro_standard' | 'pro_premium';
  targetType: 'business' | 'professional';
  tier: 'standard' | 'featured';
  durationDays: number;
  durationLabel: string;
  fallbackTitle: string;
}

export const PLAY_BILLING_SKUS: Record<PlayBillingSkuConfig['sku'], PlayBillingSkuConfig> = {
  biz_standard_6m: {
    sku: 'biz_standard_6m',
    planId: 'biz_standard',
    targetType: 'business',
    tier: 'standard',
    durationDays: 180,
    durationLabel: '6 Months',
    fallbackTitle: 'Standard Business Listing (6 Months)',
  },
  biz_premium_1y: {
    sku: 'biz_premium_1y',
    planId: 'biz_premium',
    targetType: 'business',
    tier: 'featured',
    durationDays: 365,
    durationLabel: '1 Year',
    fallbackTitle: 'Premium Featured Business (1 Year)',
  },
  pro_standard_6m: {
    sku: 'pro_standard_6m',
    planId: 'pro_standard',
    targetType: 'professional',
    tier: 'standard',
    durationDays: 180,
    durationLabel: '6 Months',
    fallbackTitle: 'Standard Pro Listing (6 Months)',
  },
  pro_premium_1y: {
    sku: 'pro_premium_1y',
    planId: 'pro_premium',
    targetType: 'professional',
    tier: 'featured',
    durationDays: 365,
    durationLabel: '1 Year',
    fallbackTitle: 'Elite Pro Listing (1 Year)',
  },
};

export const BUSINESS_PLAY_SKUS: PlayBillingSkuConfig['sku'][] = [
  'biz_standard_6m',
  'biz_premium_1y',
];

export const PROFESSIONAL_PLAY_SKUS: PlayBillingSkuConfig['sku'][] = [
  'pro_standard_6m',
  'pro_premium_1y',
];
