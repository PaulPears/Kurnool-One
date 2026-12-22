import crypto from 'crypto';

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const ANDROID_PUBLISHER_SCOPE = 'https://www.googleapis.com/auth/androidpublisher';
export const KURNOOL_ONE_ANDROID_PACKAGE = 'com.kurnoolone';

interface ServiceAccountCreds {
  client_email: string;
  private_key: string;
}

export interface GooglePlayProductPurchase {
  kind?: string;
  purchaseTimeMillis?: string;
  purchaseState?: number; // 0 = Purchased, 1 = Canceled, 2 = Pending
  consumptionState?: number; // 0 = Yet to be consumed, 1 = Consumed
  developerPayload?: string;
  orderId?: string;
  purchaseType?: number; // 0 = Test, 1 = Promo, 2 = Rewarded
  acknowledgementState?: number; // 0 = Yet to be acknowledged, 1 = Acknowledged
  obfuscatedExternalAccountId?: string;
  obfuscatedExternalProfileId?: string;
  regionCode?: string;
}

let cachedToken: { accessToken: string; expiresAtMs: number } | null = null;

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function getPlayServiceAccount(): ServiceAccountCreds | null {
  const raw = (process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_KEY || '').trim();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.client_email && parsed?.private_key) {
      return {
        client_email: String(parsed.client_email),
        private_key: String(parsed.private_key).replace(/\\n/g, '\n'),
      };
    }
  } catch (err) {
    console.error('Failed to parse GOOGLE_PLAY_SERVICE_ACCOUNT_KEY:', err);
  }
  return null;
}

export function isGooglePlayBillingConfigured(): boolean {
  return Boolean(getPlayServiceAccount());
}

async function getGooglePlayAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAtMs - 60_000) {
    return cachedToken.accessToken;
  }

  const creds = getPlayServiceAccount();
  if (!creds) {
    throw new Error('GOOGLE_PLAY_SERVICE_ACCOUNT_KEY is not configured on server.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: creds.client_email,
      scope: ANDROID_PUBLISHER_SCOPE,
      aud: GOOGLE_TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );

  const signingInput = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(creds.private_key));
  const assertion = `${signingInput}.${signature}`;

  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData?.access_token) {
    throw new Error(
      `Google OAuth token exchange failed (${tokenRes.status}): ${tokenData?.error_description || tokenData?.error || 'unknown error'}`
    );
  }

  const expiresInSec = Number(tokenData.expires_in || 3600);
  cachedToken = {
    accessToken: String(tokenData.access_token),
    expiresAtMs: Date.now() + expiresInSec * 1000,
  };
  return cachedToken.accessToken;
}

export async function verifyGooglePlayProductPurchase(
  productId: string,
  purchaseToken: string,
  packageName: string = KURNOOL_ONE_ANDROID_PACKAGE
): Promise<GooglePlayProductPurchase> {
  const accessToken = await getGooglePlayAccessToken();
  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(
    packageName
  )}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}`;

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      `Google Play purchase verification failed (${res.status}): ${data?.error?.message || 'unknown error'}`
    );
  }
  return data as GooglePlayProductPurchase;
}

export async function consumeGooglePlayProductPurchase(
  productId: string,
  purchaseToken: string,
  packageName: string = KURNOOL_ONE_ANDROID_PACKAGE
): Promise<void> {
  const accessToken = await getGooglePlayAccessToken();
  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(
    packageName
  )}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}:consume`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok && res.status !== 204) {
    const data = await res.json().catch(() => ({}));
    throw new Error(
      `Google Play consume failed (${res.status}): ${data?.error?.message || 'unknown error'}`
    );
  }
}
