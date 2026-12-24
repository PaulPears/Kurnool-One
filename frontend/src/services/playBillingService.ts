import { Platform } from 'react-native';
import {
  initConnection,
  endConnection,
  getProducts,
  requestPurchase,
  finishTransaction,
  flushFailedPurchasesCachedAsPendingAndroid,
  purchaseUpdatedListener,
  purchaseErrorListener,
  type Product,
  type ProductPurchase,
  type PurchaseError,
} from 'react-native-iap';
import { auth } from '../config/firebase';
import {
  PLAY_BILLING_ENABLED,
  PLAY_BILLING_VERIFY_URL,
  type PlayBillingSkuConfig,
} from '../config/playBilling';

export interface PlayProductDisplay {
  sku: PlayBillingSkuConfig['sku'];
  localizedPrice: string;
  title: string;
  description: string;
}

export interface PlayVerifyResult {
  success: boolean;
  tier?: string;
  expiresAt?: string;
  alreadyProcessed?: boolean;
  error?: string;
}

let isConnected = false;

export async function initPlayBilling(): Promise<boolean> {
  if (!PLAY_BILLING_ENABLED || Platform.OS !== 'android') return false;
  if (isConnected) return true;
  try {
    const ok = await initConnection();
    isConnected = Boolean(ok);
    if (isConnected) {
      await flushFailedPurchasesCachedAsPendingAndroid().catch(() => {});
    }
    return isConnected;
  } catch (err) {
    console.warn('[PlayBilling] initConnection failed:', err);
    return false;
  }
}

export async function endPlayBilling(): Promise<void> {
  if (!isConnected) return;
  try {
    await endConnection();
  } catch {
    // ignore cleanup errors
  } finally {
    isConnected = false;
  }
}

export async function fetchPlayProducts(
  skus: PlayBillingSkuConfig['sku'][]
): Promise<Record<string, PlayProductDisplay>> {
  const result: Record<string, PlayProductDisplay> = {};
  if (!PLAY_BILLING_ENABLED || Platform.OS !== 'android' || skus.length === 0) {
    return result;
  }
  const ready = await initPlayBilling();
  if (!ready) return result;

  try {
    const products: Product[] = await getProducts({ skus });
    for (const p of products) {
      const id = p.productId as PlayBillingSkuConfig['sku'];
      result[id] = {
        sku: id,
        localizedPrice: p.localizedPrice || '',
        title: p.title || '',
        description: p.description || '',
      };
    }
  } catch (err) {
    console.warn('[PlayBilling] getProducts failed:', err);
  }
  return result;
}

export async function requestPlayPlanPurchase(
  sku: PlayBillingSkuConfig['sku']
): Promise<void> {
  if (!PLAY_BILLING_ENABLED || Platform.OS !== 'android') {
    throw new Error('Google Play Billing is not enabled on this build.');
  }
  const ready = await initPlayBilling();
  if (!ready) {
    throw new Error('Unable to connect to Google Play Store. Please try again.');
  }
  await requestPurchase({ skus: [sku] });
}

export async function verifyPlayPurchaseOnServer(params: {
  purchase: ProductPurchase;
  targetType: 'business' | 'professional';
  targetId: string;
}): Promise<PlayVerifyResult> {
  const { purchase, targetType, targetId } = params;
  const user = auth.currentUser;
  if (!user) {
    return { success: false, error: 'Please sign in again to verify your purchase.' };
  }

  const purchaseToken = purchase.purchaseToken;
  if (!purchaseToken) {
    return { success: false, error: 'Missing Google Play purchase token.' };
  }

  try {
    const idToken = await user.getIdToken(true);
    const body: Record<string, string> = {
      productId: purchase.productId,
      purchaseToken,
      packageName: 'com.kurnoolone',
    };
    if (targetType === 'business') {
      body.businessId = targetId;
    } else {
      body.professionalId = targetId;
    }

    const res = await fetch(PLAY_BILLING_VERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      return {
        success: false,
        error: data?.error || `Verification failed (HTTP ${res.status}).`,
      };
    }

    // Server already verified & consumed via Play Developer API; finish local client transaction cleanly
    await finishTransaction({ purchase, isConsumable: true }).catch(() => {});

    return {
      success: true,
      tier: data.tier,
      expiresAt: data.expiresAt,
      alreadyProcessed: Boolean(data.alreadyProcessed),
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Network error while verifying Google Play purchase.',
    };
  }
}

export function subscribePlayPurchaseListeners(
  onPurchase: (purchase: ProductPurchase) => void,
  onError: (error: PurchaseError) => void
): () => void {
  if (!PLAY_BILLING_ENABLED || Platform.OS !== 'android') {
    return () => {};
  }
  const updateSub = purchaseUpdatedListener((purchase) => {
    onPurchase(purchase as ProductPurchase);
  });
  const errorSub = purchaseErrorListener((err) => {
    onError(err);
  });
  return () => {
    updateSub.remove();
    errorSub.remove();
  };
}
