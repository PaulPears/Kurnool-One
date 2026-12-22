import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getAdminDb, FieldValue } from '@/config/firebaseAdmin';
import { KURNOOL_ONE_ANDROID_PACKAGE } from '@/lib/googlePlayApi';

function verifySecret(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Google Play Real-Time Developer Notifications (RTDN) via Cloud Pub/Sub Push.
 * Handles ONE_TIME_PRODUCT_CANCELED (notificationType === 2) and voidedPurchaseNotification
 * by transacting full refund reversal on Firestore payments, subscriptions, listings & partner ledger.
 */
export async function POST(req: NextRequest) {
  try {
    const expectedSecret = (process.env.GOOGLE_PLAY_RTDN_SECRET || '').trim();
    if (!expectedSecret) {
      return NextResponse.json(
        { success: false, error: 'GOOGLE_PLAY_RTDN_SECRET not configured.' },
        { status: 503 }
      );
    }

    const headerSecret = (req.headers.get('x-rtdn-secret') || '').trim();
    const querySecret = (req.nextUrl.searchParams.get('secret') || '').trim();
    if (!verifySecret(headerSecret || querySecret, expectedSecret)) {
      return NextResponse.json({ success: false, error: 'Unauthorized RTDN request.' }, { status: 401 });
    }

    const envelope = await req.json().catch(() => ({}));
    const rawData = envelope?.message?.data;
    if (!rawData || typeof rawData !== 'string') {
      return NextResponse.json({ status: 'ok', ignored: true });
    }

    const decodedStr = Buffer.from(rawData, 'base64').toString('utf8');
    const notification = JSON.parse(decodedStr);

    if (notification?.packageName && notification.packageName !== KURNOOL_ONE_ANDROID_PACKAGE) {
      return NextResponse.json({ status: 'ok', ignored: true });
    }

    // Handle Google Play test notifications cleanly
    if (notification?.testNotification) {
      return NextResponse.json({ status: 'ok', testReceived: true });
    }

    const otp = notification?.oneTimeProductNotification;
    const voided = notification?.voidedPurchaseNotification;

    const isOneTimeCanceled = Boolean(otp && Number(otp.notificationType) === 2 && otp.purchaseToken);
    const isVoidedPurchase = Boolean(voided && (voided.purchaseToken || voided.orderId));

    if (!isOneTimeCanceled && !isVoidedPurchase) {
      return NextResponse.json({ status: 'ok', received: true });
    }

    const purchaseToken = String(otp?.purchaseToken || voided?.purchaseToken || '').trim();
    const gpOrderId = String(voided?.orderId || '').trim();
    const adminDb = getAdminDb();

    // Locate authoritative payment document via purchaseTokenHash lock or googlePlayOrderId
    let orderDocId = '';
    if (purchaseToken) {
      const tokenHash = crypto.createHash('sha256').update(purchaseToken).digest('hex');
      const lockSnap = await adminDb.collection('google_play_tokens').doc(tokenHash).get();
      if (lockSnap.exists && lockSnap.data()?.orderId) {
        orderDocId = String(lockSnap.data()?.orderId);
      }
    }

    if (!orderDocId && gpOrderId) {
      const qSnap = await adminDb
        .collection('payments')
        .where('googlePlayOrderId', '==', gpOrderId)
        .limit(1)
        .get();
      if (!qSnap.empty) {
        orderDocId = qSnap.docs[0].id;
      }
    }

    if (!orderDocId) {
      return NextResponse.json({ status: 'ok', matched: false });
    }

    const payRef = adminDb.collection('payments').doc(orderDocId);
    const subRef = adminDb.collection('subscriptions').doc(orderDocId);
    const ledgerRef = adminDb.collection('partner_ledger').doc(orderDocId);

    await adminDb.runTransaction(async (tx) => {
      const paySnap = await tx.get(payRef);
      if (!paySnap.exists) return;
      const payData = paySnap.data() || {};
      if (payData.status === 'refunded') return;

      const ledgerSnap = await tx.get(ledgerRef);
      const ledgerData = ledgerSnap.exists ? ledgerSnap.data() || {} : null;
      const commAmt = Number(ledgerData?.commissionAmount || 0);
      const canReversePending = Boolean(
        ledgerData && ledgerData.status === 'pending_payout' && ledgerData.partnerUid && commAmt > 0
      );
      const partnerRef = canReversePending
        ? adminDb.collection('partners').doc(String(ledgerData!.partnerUid))
        : null;
      const partnerSnap = partnerRef ? await tx.get(partnerRef) : null;

      const targetRef = payData.businessId
        ? adminDb.collection('businesses').doc(String(payData.businessId))
        : payData.professionalId
        ? adminDb.collection('professionals').doc(String(payData.professionalId))
        : null;
      const targetSnap = targetRef ? await tx.get(targetRef) : null;

      tx.update(payRef, {
        status: 'refunded',
        refundType: 'FULL',
        refundAmount: Number(payData.amount || 0),
        refundId: gpOrderId || `RTDN_${Date.now()}`,
        refundedVia: 'google_play_rtdn',
        refundedAt: FieldValue.serverTimestamp(),
      });

      tx.set(
        subRef,
        { status: 'refunded', updatedAt: FieldValue.serverTimestamp() },
        { merge: true }
      );

      if (ledgerSnap.exists && ledgerData && ledgerData.status !== 'reversed') {
        tx.update(ledgerRef, {
          status: 'reversed',
          reversedAt: FieldValue.serverTimestamp(),
        });
        if (canReversePending && partnerRef && partnerSnap && partnerSnap.exists) {
          const currentPending = Number(partnerSnap.data()?.pendingCommission || 0);
          const currentCount = Number(partnerSnap.data()?.onboardedCount || 0);
          tx.update(partnerRef, {
            pendingCommission: Math.max(0, currentPending - commAmt),
            onboardedCount: Math.max(0, currentCount - 1),
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
      }

      if (targetRef && targetSnap && targetSnap.exists && targetSnap.data()?.orderId === orderDocId) {
        if (payData.businessId) {
          tx.update(targetRef, {
            paymentStatus: 'refunded',
            tier: 'free',
            planId: 'free',
            planExpiresAt: '',
            verificationBadge: 'none',
            updatedAt: FieldValue.serverTimestamp(),
          });
        } else if (payData.professionalId) {
          tx.update(targetRef, {
            paymentStatus: 'refunded',
            tier: 'free',
            planId: 'free',
            planExpiresAt: '',
            verifiedProfessional: false,
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
      }
    });

    return NextResponse.json({ status: 'ok', revoked: true, orderId: orderDocId });
  } catch (err) {
    console.error('Google Play RTDN webhook error:', err);
    return NextResponse.json({ success: false, error: 'RTDN processing error' }, { status: 500 });
  }
}
