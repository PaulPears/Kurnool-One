import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getAdminAuth, getAdminDb, FieldValue, calculatePartnerCommission } from '@/config/firebaseAdmin';
import { GOOGLE_PLAY_SKU_TO_PLAN } from '@/config/pricing';
import {
  KURNOOL_ONE_ANDROID_PACKAGE,
  isGooglePlayBillingConfigured,
  verifyGooglePlayProductPurchase,
  consumeGooglePlayProductPurchase,
} from '@/lib/googlePlayApi';

function getISTDateString(d: Date = new Date()): string {
  const ist = new Date(d.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().split('T')[0];
}

function computeStackedExpiry(durationDays: number, existingExpiry?: string): string {
  const now = new Date();
  let base = now;
  if (existingExpiry) {
    const parsed = new Date(existingExpiry.includes('T') ? existingExpiry : `${existingExpiry}T23:59:59+05:30`);
    if (!Number.isNaN(parsed.getTime()) && parsed.getTime() > now.getTime()) {
      base = parsed;
    }
  }
  const next = new Date(base.getTime());
  next.setDate(next.getDate() + durationDays);
  return getISTDateString(next);
}

function sanitizeDocId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!idToken) {
      return NextResponse.json(
        { success: false, error: 'Authentication required to verify Google Play purchase.' },
        { status: 401 }
      );
    }

    if (!isGooglePlayBillingConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Google Play Billing server verification is not enabled yet.' },
        { status: 503 }
      );
    }

    const adminAuth = getAdminAuth();
    const adminDb = getAdminDb();

    let decoded;
    try {
      decoded = await adminAuth.verifyIdToken(idToken);
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired authentication session.' },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const productId = String(body.productId || '').trim();
    const purchaseToken = String(body.purchaseToken || '').trim();
    const packageName = String(body.packageName || KURNOOL_ONE_ANDROID_PACKAGE).trim();
    const businessId = String(body.businessId || '').trim();
    const professionalId = String(body.professionalId || body.proId || '').trim();

    if (!productId || !purchaseToken) {
      return NextResponse.json(
        { success: false, error: 'Missing productId or purchaseToken.' },
        { status: 400 }
      );
    }

    if (packageName !== KURNOOL_ONE_ANDROID_PACKAGE) {
      return NextResponse.json(
        { success: false, error: 'Invalid Android package name.' },
        { status: 400 }
      );
    }

    const plan = GOOGLE_PLAY_SKU_TO_PLAN[productId];
    if (!plan) {
      return NextResponse.json(
        { success: false, error: `Unknown Google Play product SKU: ${productId}` },
        { status: 400 }
      );
    }

    const resolvedBusinessId = plan.targetType === 'business' ? businessId : '';
    const resolvedProId = plan.targetType === 'professional' ? professionalId : '';
    if (!resolvedBusinessId && !resolvedProId) {
      return NextResponse.json(
        {
          success: false,
          error:
            plan.targetType === 'business'
              ? 'Missing businessId for Business plan upgrade.'
              : 'Missing professionalId for Professional plan upgrade.',
        },
        { status: 400 }
      );
    }

    const targetRef = resolvedBusinessId
      ? adminDb.collection('businesses').doc(resolvedBusinessId)
      : adminDb.collection('professionals').doc(resolvedProId);

    const preTargetSnap = await targetRef.get();
    if (!preTargetSnap.exists) {
      return NextResponse.json(
        { success: false, error: 'Target listing not found.' },
        { status: 404 }
      );
    }

    const preTargetData = preTargetSnap.data() || {};
    const ownerUid = preTargetData.ownerUid || preTargetData.userId;
    if (!ownerUid || ownerUid !== decoded.uid) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: target listing belongs to another user.' },
        { status: 403 }
      );
    }

    // Authoritative server-to-server verification with Google Play Developer API
    let gpPurchase;
    try {
      gpPurchase = await verifyGooglePlayProductPurchase(productId, purchaseToken, packageName);
    } catch (err: any) {
      console.error('Google Play API verify error:', err);
      return NextResponse.json(
        { success: false, error: 'Unable to verify purchase with Google Play.' },
        { status: 502 }
      );
    }

    if (gpPurchase.purchaseState === 2) {
      return NextResponse.json(
        { success: false, pending: true, error: 'Payment is still pending confirmation in Google Play.' },
        { status: 202 }
      );
    }

    if (gpPurchase.purchaseState !== 0) {
      return NextResponse.json(
        { success: false, error: 'Purchase was canceled or is not valid.' },
        { status: 400 }
      );
    }

    const tokenHash = crypto.createHash('sha256').update(purchaseToken).digest('hex');
    const gpOrderId = String(gpPurchase.orderId || `GP_${tokenHash.slice(0, 20)}`).trim();
    const orderDocId = sanitizeDocId(`gp_${gpOrderId}`);
    const orderDocRef = adminDb.collection('payments').doc(orderDocId);
    const tokenLockRef = adminDb.collection('google_play_tokens').doc(tokenHash);

    // Resolve optional referral partner before transaction
    let partnerDocId = '';
    let partnerCodeUpper = '';
    if (preTargetData.partnerCode) {
      partnerCodeUpper = String(preTargetData.partnerCode).trim().toUpperCase();
      const pSnap = await adminDb
        .collection('partners')
        .where('partnerCode', '==', partnerCodeUpper)
        .limit(1)
        .get();
      if (!pSnap.empty) {
        partnerDocId = pSnap.docs[0].id;
      }
    }

    const isTestPurchase = gpPurchase.purchaseType === 0;
    const isStandardDuration = plan.tier === 'standard';
    const amountInr = plan.recommendedPlayAmountInr;

    const txResult = await adminDb.runTransaction(async (tx) => {
      const existingTokenSnap = await tx.get(tokenLockRef);
      if (existingTokenSnap.exists) {
        const lockData = existingTokenSnap.data() || {};
        if (lockData.userId && lockData.userId !== decoded.uid) {
          throw new Error('PURCHASE_TOKEN_OWNERSHIP_MISMATCH');
        }
        return {
          alreadyVerified: true,
          expiresAt: String(lockData.expiresAt || ''),
          orderId: String(lockData.orderId || orderDocId),
        };
      }

      const existingOrderSnap = await tx.get(orderDocRef);
      if (existingOrderSnap.exists && existingOrderSnap.data()?.status === 'paid') {
        return {
          alreadyVerified: true,
          expiresAt: String(existingOrderSnap.data()?.expiresAt || ''),
          orderId: orderDocId,
        };
      }

      const targetSnap = await tx.get(targetRef);
      if (!targetSnap.exists) {
        throw new Error('TARGET_NOT_FOUND');
      }
      const targetData = targetSnap.data() || {};
      const partnerRef = partnerDocId ? adminDb.collection('partners').doc(partnerDocId) : null;
      const partnerSnap = partnerRef ? await tx.get(partnerRef) : null;

      const expiryDateStr = computeStackedExpiry(plan.durationDays, targetData.planExpiresAt);
      const creditedOrders: string[] = Array.isArray(targetData.creditedOrderIds)
        ? targetData.creditedOrderIds
        : [];
      const isRenewal = creditedOrders.length > 0 || Boolean(targetData.partnerCommissionCredited);
      const shouldCreditPartner =
        !isTestPurchase &&
        !isRenewal &&
        Boolean(partnerRef && partnerSnap && partnerSnap.exists && partnerCodeUpper) &&
        !creditedOrders.includes(orderDocId);

      const entityName = String(
        targetData.name_en ||
          targetData.fullName ||
          (resolvedBusinessId ? 'Business Listing' : 'Professional Profile')
      );
      const contactPhone = String(targetData.phone || targetData.whatsapp || '');
      const userEmail = String(decoded.email || targetData.ownerEmail || '');

      if (resolvedBusinessId) {
        tx.update(targetRef, {
          paymentStatus: 'paid',
          paymentId: gpOrderId,
          orderId: orderDocId,
          planId: plan.planId,
          tier: plan.tier,
          verificationBadge: 'verified_business',
          status: 'published',
          planExpiresAt: expiryDateStr,
          paidAt: FieldValue.serverTimestamp(),
          lastPaymentGateway: 'google_play',
          ...(shouldCreditPartner
            ? {
                partnerCommissionCredited: true,
                creditedOrderIds: [...creditedOrders, orderDocId],
              }
            : {}),
        });
      } else {
        tx.update(targetRef, {
          paymentStatus: 'paid',
          paymentId: gpOrderId,
          orderId: orderDocId,
          planId: plan.planId,
          tier: plan.tier,
          verifiedProfessional: true,
          status: 'active',
          planExpiresAt: expiryDateStr,
          paidAt: FieldValue.serverTimestamp(),
          lastPaymentGateway: 'google_play',
          ...(shouldCreditPartner
            ? {
                partnerCommissionCredited: true,
                creditedOrderIds: [...creditedOrders, orderDocId],
              }
            : {}),
        });
      }

      tx.set(orderDocRef, {
        orderId: orderDocId,
        googlePlayOrderId: gpOrderId,
        paymentId: gpOrderId,
        purchaseToken,
        purchaseTokenHash: tokenHash,
        googlePlayProductId: productId,
        packageName,
        gateway: 'google_play',
        isTestPurchase,
        status: 'paid',
        userId: decoded.uid,
        email: userEmail,
        phone: contactPhone,
        businessId: resolvedBusinessId,
        professionalId: resolvedProId,
        businessName: entityName,
        targetType: plan.targetType,
        planId: plan.planId,
        planName: `${plan.name.split('—')[0].trim()} — ${plan.durationLabel} (Google Play)`,
        amount: amountInr,
        currency: 'INR',
        partnerCode: partnerCodeUpper || '',
        isRenewal,
        expiresAt: expiryDateStr,
        createdAt: FieldValue.serverTimestamp(),
        verifiedAt: FieldValue.serverTimestamp(),
      });

      tx.set(adminDb.collection('subscriptions').doc(orderDocId), {
        entityId: resolvedBusinessId || resolvedProId,
        entityName,
        entityType: plan.targetType,
        userId: decoded.uid,
        userEmail,
        planId: plan.planId,
        planName: resolvedBusinessId
          ? isStandardDuration
            ? 'Kurnool One Business Listing — 6 months (Google Play)'
            : 'Kurnool One Business Listing — 1 year (Google Play)'
          : isStandardDuration
          ? 'Kurnool One Professional Listing — 6 months (Google Play)'
          : 'Kurnool One Professional Listing — 1 year (Google Play)',
        amount: amountInr,
        currency: 'INR',
        gateway: 'google_play',
        isTestPurchase,
        startDate: getISTDateString(),
        expiresAt: expiryDateStr,
        paymentId: gpOrderId,
        transactionId: gpOrderId,
        orderId: orderDocId,
        partnerCode: partnerCodeUpper || '',
        isRenewal,
        status: 'active',
        customerPhone: contactPhone,
        userPhone: contactPhone,
        createdAt: FieldValue.serverTimestamp(),
      });

      tx.set(tokenLockRef, {
        orderId: orderDocId,
        googlePlayOrderId: gpOrderId,
        productId,
        userId: decoded.uid,
        businessId: resolvedBusinessId,
        professionalId: resolvedProId,
        expiresAt: expiryDateStr,
        createdAt: FieldValue.serverTimestamp(),
      });

      if (shouldCreditPartner && partnerRef) {
        const commissionAmt = calculatePartnerCommission(plan.targetType, plan.planId, false);
        if (commissionAmt > 0) {
          tx.update(partnerRef, {
            pendingCommission: FieldValue.increment(commissionAmt),
            onboardedCount: FieldValue.increment(1),
            updatedAt: new Date().toISOString(),
          });
          tx.set(adminDb.collection('partner_ledger').doc(orderDocId), {
            partnerUid: partnerRef.id,
            partnerCode: partnerCodeUpper,
            entityType: plan.targetType,
            entityId: resolvedBusinessId || resolvedProId,
            entityName,
            commissionType: 'initial',
            commissionAmount: commissionAmt,
            orderId: orderDocId,
            paymentId: gpOrderId,
            gateway: 'google_play',
            status: 'pending_payout',
            createdAt: FieldValue.serverTimestamp(),
          });
        }
      }

      return { alreadyVerified: false, expiresAt: expiryDateStr, orderId: orderDocId };
    });

    // Consume the one-time purchase server-side so the merchant can renew again in the future
    let consumed = gpPurchase.consumptionState === 1;
    if (!consumed) {
      try {
        await consumeGooglePlayProductPurchase(productId, purchaseToken, packageName);
        consumed = true;
      } catch (consumeErr) {
        console.warn('Google Play server-side consume warning (client will retry finishTransaction):', consumeErr);
      }
    }

    return NextResponse.json({
      success: true,
      alreadyVerified: txResult.alreadyVerified,
      consumed,
      orderId: txResult.orderId,
      googlePlayOrderId: gpOrderId,
      businessId: resolvedBusinessId,
      professionalId: resolvedProId,
      planId: plan.planId,
      tier: plan.tier,
      expiresAt: txResult.expiresAt,
      message: txResult.alreadyVerified
        ? 'Google Play purchase was already verified.'
        : 'Google Play purchase verified and listing activated across App & Website!',
    });
  } catch (err: any) {
    if (err?.message === 'PURCHASE_TOKEN_OWNERSHIP_MISMATCH') {
      return NextResponse.json(
        { success: false, error: 'This purchase token has already been redeemed by another account.' },
        { status: 409 }
      );
    }
    console.error('Google Play verify route error:', err);
    return NextResponse.json(
      { success: false, error: 'Google Play verification failed. Please contact support.' },
      { status: 500 }
    );
  }
}
