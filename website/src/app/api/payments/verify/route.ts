import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getAdminAuth, getAdminDb, FieldValue, calculatePartnerCommission } from '@/config/firebaseAdmin';

const STANDARD_PLAN_IDS = new Set([
  'biz_standard',
  'pro_standard',
  'biz_monthly',
  'biz_half_yearly',
  'pro_monthly',
  'pro_half_yearly',
  'standard',
  'verified',
  'half_yearly',
  'monthly',
]);

function isProPlanId(planId: string): boolean {
  return planId.startsWith('pro_');
}

function computeStackedExpiry(durationDays: number, existingExpiry?: string): string {
  const now = new Date();
  let base = now;
  if (existingExpiry) {
    const parsed = new Date(existingExpiry);
    if (!Number.isNaN(parsed.getTime()) && parsed.getTime() > now.getTime()) {
      base = parsed;
    }
  }
  const next = new Date(base.getTime());
  next.setDate(next.getDate() + durationDays);
  return next.toISOString().split('T')[0];
}

export async function POST(req: NextRequest) {
  try {
    // Require authenticated user session
    const authHeader = req.headers.get('authorization') || '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!idToken) {
      return NextResponse.json(
        { success: false, error: 'Authentication required to verify payment.' },
        { status: 401 }
      );
    }

    const adminDb = getAdminDb();
    const adminAuth = getAdminAuth();
    let decoded;
    try {
      decoded = await adminAuth.verifyIdToken(idToken);
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired session.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const resolvedOrderId = String(body.razorpay_order_id || body.orderId || '').trim();
    const resolvedPaymentId = String(body.razorpay_payment_id || body.paymentId || '').trim();
    const resolvedSignature = String(body.razorpay_signature || body.signature || '').trim();
    const bodyBizId = String(body.businessId || '').trim();
    const bodyProId = String(body.professionalId || body.proId || '').trim();

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      console.error('RAZORPAY_KEY_SECRET is not configured on server');
      return NextResponse.json(
        { success: false, error: 'Payment gateway configuration error. Please contact support.' },
        { status: 500 }
      );
    }

    if (!resolvedOrderId || !resolvedPaymentId || !resolvedSignature) {
      return NextResponse.json(
        { success: false, error: 'Missing payment signature verification parameters' },
        { status: 400 }
      );
    }

    // Constant-time HMAC-SHA256 verification
    const generatedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${resolvedOrderId}|${resolvedPaymentId}`)
      .digest('hex');

    const sigBufA = Buffer.from(generatedSignature, 'utf8');
    const sigBufB = Buffer.from(resolvedSignature, 'utf8');
    if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
      return NextResponse.json(
        { success: false, error: 'Cryptographic signature verification failed' },
        { status: 400 }
      );
    }

    // Locate authoritative payment order doc (new orders keyed by orderId; fallback query for legacy docs)
    let orderDocRef = adminDb.collection('payments').doc(resolvedOrderId);
    let initialSnap = await orderDocRef.get();
    if (!initialSnap.exists) {
      const legacyQuery = await adminDb
        .collection('payments')
        .where('orderId', '==', resolvedOrderId)
        .limit(1)
        .get();
      if (legacyQuery.empty) {
        return NextResponse.json(
          { success: false, error: 'Authoritative payment order record not found.' },
          { status: 400 }
        );
      }
      orderDocRef = legacyQuery.docs[0].ref;
      initialSnap = legacyQuery.docs[0];
    }

    const prePayData = initialSnap.data() || {};
    if (prePayData.userId && prePayData.userId !== decoded.uid) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: payment order belongs to another user.' },
        { status: 403 }
      );
    }

    const authoritativePlanId = String(prePayData.planId || '').trim();
    const isProPlan = prePayData.targetType === 'professional' || isProPlanId(authoritativePlanId);
    const resolvedBusinessId = isProPlan ? '' : String(prePayData.businessId || bodyBizId || '').trim();
    const resolvedProId = isProPlan ? String(prePayData.professionalId || bodyProId || '').trim() : '';

    // Lookup partner doc outside transaction if listing has a partnerCode
    let partnerDocId = '';
    let partnerCodeUpper = '';
    const targetRef = resolvedBusinessId
      ? adminDb.collection('businesses').doc(resolvedBusinessId)
      : resolvedProId
      ? adminDb.collection('professionals').doc(resolvedProId)
      : null;

    if (targetRef) {
      const preTargetSnap = await targetRef.get();
      const targetData = preTargetSnap.data();
      // Verify ownership if entity ID came from body fallback
      if (preTargetSnap.exists) {
        const owner = targetData?.ownerUid || targetData?.userId;
        if (owner && owner !== decoded.uid) {
          return NextResponse.json(
            { success: false, error: 'Forbidden: target listing belongs to another user.' },
            { status: 403 }
          );
        }
        if (targetData?.partnerCode) {
          partnerCodeUpper = String(targetData.partnerCode).trim().toUpperCase();
          const pSnap = await adminDb
            .collection('partners')
            .where('partnerCode', '==', partnerCodeUpper)
            .limit(1)
            .get();
          if (!pSnap.empty) {
            partnerDocId = pSnap.docs[0].id;
          }
        }
      }
    }

    const isStandardDuration = STANDARD_PLAN_IDS.has(authoritativePlanId);
    const durationDays = isStandardDuration ? 180 : 365;

    // Atomic Firestore Transaction prevents concurrent verify + webhook double-activation
    const txResult = await adminDb.runTransaction(async (tx) => {
      const orderSnap = await tx.get(orderDocRef);
      const payData = orderSnap.data() || {};

      if (payData.status === 'paid' || payData.status === 'captured') {
        return { alreadyVerified: true, expiresAt: payData.expiresAt || '' };
      }

      let expiryDateStr = computeStackedExpiry(durationDays);
      let targetSnap: FirebaseFirestore.DocumentSnapshot | null = null;
      let partnerSnap: FirebaseFirestore.DocumentSnapshot | null = null;

      if (targetRef) {
        targetSnap = await tx.get(targetRef);
      }
      const partnerRef = partnerDocId ? adminDb.collection('partners').doc(partnerDocId) : null;
      if (partnerRef) {
        partnerSnap = await tx.get(partnerRef);
      }

      const orderAmountInr = Number(payData.amount || 0);
      const orderPhone = String(payData.phone || '');
      const orderEntityName = String(payData.businessName || '');

      if (targetRef && targetSnap && targetSnap.exists) {
        const targetData = targetSnap.data() || {};
        expiryDateStr = computeStackedExpiry(durationDays, targetData.planExpiresAt);

        const creditedOrders: string[] = Array.isArray(targetData.creditedOrderIds)
          ? targetData.creditedOrderIds
          : [];
        const shouldCreditPartner =
          Boolean(partnerRef && partnerSnap && partnerSnap.exists && partnerCodeUpper) &&
          !creditedOrders.includes(resolvedOrderId);

        if (resolvedBusinessId) {
          tx.update(targetRef, {
            paymentStatus: 'paid',
            paymentId: resolvedPaymentId,
            orderId: resolvedOrderId,
            planId: authoritativePlanId || 'biz_standard',
            tier: isStandardDuration ? 'standard' : 'featured',
            verificationBadge: 'verified',
            status: 'published',
            planExpiresAt: expiryDateStr,
            paidAt: FieldValue.serverTimestamp(),
            ...(shouldCreditPartner
              ? {
                  partnerCommissionCredited: true,
                  creditedOrderIds: [...creditedOrders, resolvedOrderId],
                }
              : {}),
          });
        } else if (resolvedProId) {
          tx.update(targetRef, {
            paymentStatus: 'paid',
            paymentId: resolvedPaymentId,
            orderId: resolvedOrderId,
            planId: authoritativePlanId || 'pro_standard',
            tier: isStandardDuration ? 'standard' : 'featured',
            verifiedProfessional: true,
            status: 'active',
            planExpiresAt: expiryDateStr,
            paidAt: FieldValue.serverTimestamp(),
            ...(shouldCreditPartner
              ? {
                  partnerCommissionCredited: true,
                  creditedOrderIds: [...creditedOrders, resolvedOrderId],
                }
              : {}),
          });
        }

        // Deterministic subscription ledger doc keyed by orderId (prevents duplicates)
        tx.set(adminDb.collection('subscriptions').doc(resolvedOrderId), {
          entityId: resolvedBusinessId || resolvedProId,
          entityName:
            orderEntityName ||
            targetData.name_en ||
            targetData.fullName ||
            (resolvedBusinessId ? 'Business Listing' : 'Professional Profile'),
          entityType: resolvedBusinessId ? 'business' : 'professional',
          userId: decoded.uid,
          userEmail: decoded.email || payData.email || '',
          planId: authoritativePlanId || (resolvedBusinessId ? 'biz_standard' : 'pro_standard'),
          planName: resolvedBusinessId
            ? isStandardDuration
              ? 'Standard Business (6 Months)'
              : 'Premium Featured Business (1 Year)'
            : isStandardDuration
            ? 'Standard Professional (6 Months)'
            : 'Professional Elite (1 Year)',
          amount: orderAmountInr || (resolvedBusinessId ? (isStandardDuration ? 399 : 999) : isStandardDuration ? 199 : 499),
          currency: 'INR',
          startDate: new Date().toISOString().split('T')[0],
          expiresAt: expiryDateStr,
          paymentId: resolvedPaymentId,
          transactionId: resolvedPaymentId,
          orderId: resolvedOrderId,
          partnerCode: partnerCodeUpper || '',
          status: 'active',
          customerPhone: orderPhone,
          userPhone: orderPhone,
          createdAt: FieldValue.serverTimestamp(),
        });

        if (shouldCreditPartner && partnerRef) {
          const isRenewal = creditedOrders.length > 0 || Boolean(targetData.partnerCommissionCredited);
          const commissionAmt = calculatePartnerCommission(
            resolvedBusinessId ? 'business' : 'professional',
            authoritativePlanId || targetData.planId || '',
            isRenewal
          );
          tx.update(partnerRef, {
            pendingCommission: FieldValue.increment(commissionAmt),
            ...(isRenewal ? {} : { onboardedCount: FieldValue.increment(1) }),
            updatedAt: new Date().toISOString(),
          });
          tx.set(adminDb.collection('partner_ledger').doc(resolvedOrderId), {
            partnerUid: partnerRef.id,
            partnerCode: partnerCodeUpper,
            entityType: resolvedBusinessId ? 'business' : 'professional',
            entityId: resolvedBusinessId || resolvedProId,
            entityName:
              targetData.name_en ||
              targetData.fullName ||
              orderEntityName ||
              'Listing',
            commissionType: isRenewal ? 'renewal' : 'initial',
            commissionAmount: commissionAmt,
            orderId: resolvedOrderId,
            paymentId: resolvedPaymentId,
            status: 'pending_payout',
            createdAt: FieldValue.serverTimestamp(),
          });
        }
      }

      // Mark authoritative payment doc as paid inside the same transaction
      tx.update(orderDocRef, {
        status: 'paid',
        paymentId: resolvedPaymentId,
        signature: resolvedSignature,
        businessId: resolvedBusinessId,
        professionalId: resolvedProId,
        expiresAt: expiryDateStr,
        verifiedAt: FieldValue.serverTimestamp(),
      });

      return { alreadyVerified: false, expiresAt: expiryDateStr };
    });

    if (txResult.alreadyVerified) {
      return NextResponse.json({
        success: true,
        alreadyVerified: true,
        message: 'Payment was already verified.',
        expiresAt: txResult.expiresAt,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Payment verified successfully and listing activated!',
      businessId: resolvedBusinessId,
      professionalId: resolvedProId,
      planId: authoritativePlanId,
      expiresAt: txResult.expiresAt,
    });
  } catch (error: any) {
    console.error('verify payment error:', error);
    return NextResponse.json(
      { success: false, error: 'Payment verification failed. Please contact support.' },
      { status: 500 }
    );
  }
}
