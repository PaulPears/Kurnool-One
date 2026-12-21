import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb, FieldValue, calculatePartnerCommission } from '@/config/firebaseAdmin';

const CASHFREE_API_VERSION = '2023-08-01';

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

export async function POST(req: NextRequest) {
  try {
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
    const resolvedOrderId = String(body.orderId || body.order_id || '').trim();
    const bodyBizId = String(body.businessId || '').trim();
    const bodyProId = String(body.professionalId || body.proId || '').trim();

    if (!resolvedOrderId) {
      return NextResponse.json(
        { success: false, error: 'Missing orderId for payment verification.' },
        { status: 400 }
      );
    }

    const appId = (process.env.CASHFREE_APP_ID || '').trim();
    const secretKey = (process.env.CASHFREE_SECRET_KEY || '').trim();
    const cfEnv = (process.env.CASHFREE_ENV || 'sandbox').trim().toLowerCase() === 'production'
      ? 'production'
      : 'sandbox';

    if (!appId || !secretKey) {
      console.error('CASHFREE_APP_ID or CASHFREE_SECRET_KEY is not configured on server');
      return NextResponse.json(
        { success: false, error: 'Payment gateway configuration error. Please contact support.' },
        { status: 500 }
      );
    }

    const orderDocRef = adminDb.collection('payments').doc(resolvedOrderId);
    const initialSnap = await orderDocRef.get();
    if (!initialSnap.exists) {
      return NextResponse.json(
        { success: false, error: 'Authoritative payment order record not found.' },
        { status: 404 }
      );
    }

    const prePayData = initialSnap.data() || {};
    if (prePayData.userId && prePayData.userId !== decoded.uid) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: payment order belongs to another user.' },
        { status: 403 }
      );
    }

    // Fast-path if already activated (e.g., webhook beat client verify)
    if (prePayData.status === 'paid' || prePayData.status === 'captured') {
      return NextResponse.json({
        success: true,
        alreadyVerified: true,
        message: 'Payment was already verified.',
        businessId: prePayData.businessId || '',
        professionalId: prePayData.professionalId || '',
        planId: prePayData.planId || '',
        expiresAt: prePayData.expiresAt || '',
      });
    }

    // Authoritative server-to-server verification with Cashfree PG API
    const baseUrl = (prePayData.environment || cfEnv) === 'production'
      ? 'https://api.cashfree.com/pg'
      : 'https://sandbox.cashfree.com/pg';

    const cfHeaders = {
      'x-api-version': CASHFREE_API_VERSION,
      'x-client-id': appId,
      'x-client-secret': secretKey,
    };

    const cfOrderRes = await fetch(`${baseUrl}/orders/${encodeURIComponent(resolvedOrderId)}`, {
      method: 'GET',
      headers: cfHeaders,
    });
    const cfOrder = await cfOrderRes.json().catch(() => ({}));
    if (!cfOrderRes.ok) {
      console.error('Cashfree order lookup failed:', cfOrderRes.status, cfOrder);
      return NextResponse.json(
        { success: false, error: 'Unable to verify order status with payment gateway.' },
        { status: 502 }
      );
    }

    if (String(cfOrder.order_status || '').toUpperCase() !== 'PAID') {
      return NextResponse.json(
        {
          success: false,
          orderStatus: cfOrder.order_status || 'ACTIVE',
          error: 'Payment has not been completed yet.',
        },
        { status: 400 }
      );
    }

    // Verify exact INR amount matches our authoritative order record
    const expectedAmount = Number(prePayData.amount || 0);
    const paidAmount = Number(cfOrder.order_amount || 0);
    if (expectedAmount > 0 && Math.abs(paidAmount - expectedAmount) > 0.01) {
      return NextResponse.json(
        { success: false, error: 'Payment amount mismatch detected.' },
        { status: 400 }
      );
    }

    // Fetch Cashfree payment ID (cf_payment_id) for receipt & audit trail
    let resolvedPaymentId = String(cfOrder.cf_order_id || resolvedOrderId);
    try {
      const cfPayRes = await fetch(`${baseUrl}/orders/${encodeURIComponent(resolvedOrderId)}/payments`, {
        method: 'GET',
        headers: cfHeaders,
      });
      const cfPayments = await cfPayRes.json().catch(() => []);
      if (Array.isArray(cfPayments)) {
        const successPayment = cfPayments.find(
          (p: any) => String(p?.payment_status || '').toUpperCase() === 'SUCCESS'
        );
        if (successPayment?.cf_payment_id) {
          resolvedPaymentId = String(successPayment.cf_payment_id);
        }
      }
    } catch {}

    const authoritativePlanId = String(prePayData.planId || '').trim();
    const isProPlan = prePayData.targetType === 'professional' || isProPlanId(authoritativePlanId);
    const resolvedBusinessId = isProPlan ? '' : String(prePayData.businessId || bodyBizId || '').trim();
    const resolvedProId = isProPlan ? String(prePayData.professionalId || bodyProId || '').trim() : '';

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
      if (preTargetSnap.exists) {
        const owner = targetData?.ownerUid || targetData?.userId;
        if (!owner || owner !== decoded.uid) {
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

      const orderAmountInr = Number(payData.amount || paidAmount || 0);
      const orderPhone = String(payData.phone || '');
      const orderEntityName = String(payData.businessName || '');

      if (targetRef && targetSnap && targetSnap.exists) {
        const targetData = targetSnap.data() || {};
        expiryDateStr = computeStackedExpiry(durationDays, targetData.planExpiresAt);

        const creditedOrders: string[] = Array.isArray(targetData.creditedOrderIds)
          ? targetData.creditedOrderIds
          : [];
        const isRenewal = creditedOrders.length > 0 || Boolean(targetData.partnerCommissionCredited);
        // Strictly one-time initial onboarding incentive only (no renewal commissions)
        const shouldCreditPartner =
          !isRenewal &&
          Boolean(partnerRef && partnerSnap && partnerSnap.exists && partnerCodeUpper) &&
          !creditedOrders.includes(resolvedOrderId);

        if (resolvedBusinessId) {
          tx.update(targetRef, {
            paymentStatus: 'paid',
            paymentId: resolvedPaymentId,
            orderId: resolvedOrderId,
            planId: authoritativePlanId || 'biz_standard',
            tier: isStandardDuration ? 'standard' : 'featured',
            verificationBadge: 'verified_business',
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
              ? 'Kurnool One Business Listing — 6 months'
              : 'Kurnool One Business Listing — 1 year'
            : isStandardDuration
            ? 'Kurnool One Professional Listing — 6 months'
            : 'Kurnool One Professional Listing — 1 year',
          amount: orderAmountInr || (resolvedBusinessId ? (isStandardDuration ? 399 : 999) : isStandardDuration ? 199 : 499),
          currency: 'INR',
          gateway: 'cashfree',
          startDate: getISTDateString(),
          expiresAt: expiryDateStr,
          paymentId: resolvedPaymentId,
          transactionId: resolvedPaymentId,
          orderId: resolvedOrderId,
          partnerCode: partnerCodeUpper || '',
          isRenewal,
          status: 'active',
          customerPhone: orderPhone,
          userPhone: orderPhone,
          createdAt: FieldValue.serverTimestamp(),
        });

        if (shouldCreditPartner && partnerRef) {
          const commissionAmt = calculatePartnerCommission(
            resolvedBusinessId ? 'business' : 'professional',
            authoritativePlanId || targetData.planId || '',
            false
          );
          if (commissionAmt > 0) {
            tx.update(partnerRef, {
              pendingCommission: FieldValue.increment(commissionAmt),
              onboardedCount: FieldValue.increment(1),
              updatedAt: new Date().toISOString(),
            });
            tx.set(adminDb.collection('partner_ledger').doc(resolvedOrderId), {
              partnerUid: partnerRef.id,
              partnerCode: partnerCodeUpper,
              entityType: resolvedBusinessId ? 'business' : 'professional',
              entityId: resolvedBusinessId || resolvedProId,
              entityName: targetData.name_en || targetData.fullName || orderEntityName || 'Listing',
              commissionType: 'initial',
              commissionAmount: commissionAmt,
              orderId: resolvedOrderId,
              paymentId: resolvedPaymentId,
              status: 'pending_payout',
              createdAt: FieldValue.serverTimestamp(),
            });
          }
        }
      }

      tx.update(orderDocRef, {
        status: 'paid',
        paymentId: resolvedPaymentId,
        gateway: 'cashfree',
        businessId: resolvedBusinessId,
        professionalId: resolvedProId,
        expiresAt: expiryDateStr,
        verifiedAt: FieldValue.serverTimestamp(),
      });

      return { alreadyVerified: false, expiresAt: expiryDateStr };
    });

    return NextResponse.json({
      success: true,
      alreadyVerified: txResult.alreadyVerified,
      message: txResult.alreadyVerified
        ? 'Payment was already verified.'
        : 'Payment verified successfully and listing activated!',
      businessId: resolvedBusinessId,
      professionalId: resolvedProId,
      planId: authoritativePlanId,
      expiresAt: txResult.expiresAt,
    });
  } catch (error: any) {
    console.error('Cashfree verify payment error:', error);
    return NextResponse.json(
      { success: false, error: 'Payment verification failed. Please contact support.' },
      { status: 500 }
    );
  }
}
