import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getAdminDb, FieldValue, calculatePartnerCommission } from '@/config/firebaseAdmin';

const STANDARD_PLAN_IDS = new Set([
  'biz_standard',
  'pro_standard',
  'biz_monthly',
  'biz_half_yearly',
  'pro_monthly',
  'pro_half_yearly',
  'standard',
  'verified',
  'monthly',
  'half_yearly',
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
    const rawBody = await req.text();
    const signature = req.headers.get('x-webhook-signature') || '';
    const timestamp = req.headers.get('x-webhook-timestamp') || '';
    const secret = (process.env.CASHFREE_SECRET_KEY || '').trim();

    if (!signature || !timestamp || !secret) {
      return NextResponse.json(
        { success: false, error: 'Webhook signature, timestamp, or secret missing' },
        { status: 400 }
      );
    }

    // Cashfree PG v3 HMAC-SHA256 verification: Base64(HMAC_SHA256(timestamp + rawBody, clientSecret))
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${timestamp}${rawBody}`)
      .digest('base64');

    const sigA = Buffer.from(expectedSignature, 'utf8');
    const sigB = Buffer.from(signature, 'utf8');
    if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
      console.error('Invalid Cashfree webhook signature');
      return NextResponse.json(
        { success: false, error: 'Invalid webhook signature' },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody);
    const eventType = String(payload.type || '').toUpperCase();
    const data = payload.data || {};
    const order = data.order || {};
    const payment = data.payment || {};
    const refund = data.refund || {};
    const orderId = String(order.order_id || refund.order_id || '').trim();
    const paymentId = String(payment.cf_payment_id || refund.cf_payment_id || '').trim();
    const adminDb = getAdminDb();

    // ─── PAYMENT FAILED / USER DROPPED ────────────────────────────────────────
    if (eventType === 'PAYMENT_FAILED_WEBHOOK' || eventType === 'PAYMENT_USER_DROPPED_WEBHOOK') {
      if (orderId) {
        const payRef = adminDb.collection('payments').doc(orderId);
        const snap = await payRef.get();
        if (snap.exists && snap.data()?.status === 'created') {
          await payRef.update({
            status: eventType === 'PAYMENT_USER_DROPPED_WEBHOOK' ? 'user_dropped' : 'failed',
            paymentId,
            failureReason: String(payment.payment_message || 'Payment failed or dropped').slice(0, 200),
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
      }
      return NextResponse.json({ status: 'ok', received: true });
    }

    // ─── REFUND SUCCESS (TRANSACTIONAL & IDEMPOTENT; PARTIAL-REFUND SAFE) ────
    if (eventType === 'REFUND_STATUS_WEBHOOK' && String(refund.refund_status || '').toUpperCase() === 'SUCCESS') {
      if (orderId) {
        const payRef = adminDb.collection('payments').doc(orderId);
        const subRef = adminDb.collection('subscriptions').doc(orderId);
        const ledgerRef = adminDb.collection('partner_ledger').doc(orderId);
        const refundAmount = Number(refund.refund_amount || 0);
        const refundIdStr = String(refund.cf_refund_id || refund.refund_id || '');

        await adminDb.runTransaction(async (tx) => {
          const paySnap = await tx.get(payRef);
          if (!paySnap.exists) return;
          const payData = paySnap.data() || {};
          if (payData.status === 'refunded') return;

          const paidAmount = Number(payData.amount || 0);
          const prevPartial = Number(payData.partialRefundAmount || 0);
          const cumulativeRefunded = refundAmount > 0 ? prevPartial + refundAmount : paidAmount;
          const isPartialRefund =
            refundAmount > 0 && paidAmount > 0 && cumulativeRefunded < paidAmount - 0.01;

          // Partial refund: accumulate refunded amount without revoking the customer's active listing
          if (isPartialRefund) {
            tx.update(payRef, {
              refundType: 'PARTIAL',
              partialRefundAmount: cumulativeRefunded,
              refundId: refundIdStr,
              partialRefundedAt: FieldValue.serverTimestamp(),
              updatedAt: FieldValue.serverTimestamp(),
            });
            return;
          }

          const ledgerSnap = await tx.get(ledgerRef);
          const ledgerData = ledgerSnap.exists ? ledgerSnap.data() || {} : null;
          const commAmt = Number(ledgerData?.commissionAmount || 0);
          const canReversePending =
            Boolean(ledgerData && ledgerData.status === 'pending_payout' && ledgerData.partnerUid && commAmt > 0);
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
            refundAmount: refundAmount > 0 ? refundAmount : paidAmount,
            refundId: refundIdStr,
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
            // Only decrement pendingCommission if it was still pending payout (never drive balance negative)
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

          if (targetRef && targetSnap && targetSnap.exists && targetSnap.data()?.orderId === orderId) {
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
      }
      return NextResponse.json({ status: 'ok', received: true });
    }

    // ─── PAYMENT SUCCESS (IDEMPOTENT ACTIVATION) ──────────────────────────────
    if (eventType === 'PAYMENT_SUCCESS_WEBHOOK' && orderId) {
      const orderDocRef = adminDb.collection('payments').doc(orderId);
      const preSnap = await orderDocRef.get();
      if (!preSnap.exists) {
        return NextResponse.json({ status: 'ok', ignored: true });
      }
      const prePayData = preSnap.data() || {};
      if (prePayData.status === 'paid' || prePayData.status === 'captured') {
        return NextResponse.json({ status: 'ok', alreadyProcessed: true });
      }

      // Verify paid amount matches authoritative order amount
      const expectedAmount = Number(prePayData.amount || 0);
      const paidAmount = Number(order.order_amount || payment.payment_amount || 0);
      if (expectedAmount > 0 && paidAmount > 0 && Math.abs(paidAmount - expectedAmount) > 0.01) {
        console.error(`Webhook amount mismatch for ${orderId}: expected ${expectedAmount}, got ${paidAmount}`);
        return NextResponse.json({ success: false, error: 'Amount mismatch' }, { status: 400 });
      }

      const planId = String(prePayData.planId || order.order_tags?.planId || '').trim();
      const isProPlan = prePayData.targetType === 'professional' || isProPlanId(planId);
      const businessId = isProPlan ? '' : String(prePayData.businessId || order.order_tags?.businessId || '').trim();
      const professionalId = isProPlan ? String(prePayData.professionalId || order.order_tags?.professionalId || '').trim() : '';
      const isStandardDuration = STANDARD_PLAN_IDS.has(planId);
      const durationDays = isStandardDuration ? 180 : 365;

      const targetRef = businessId
        ? adminDb.collection('businesses').doc(businessId)
        : professionalId
        ? adminDb.collection('professionals').doc(professionalId)
        : null;

      let partnerDocId = '';
      let partnerCodeUpper = '';
      if (targetRef) {
        const preTarget = await targetRef.get();
        if (preTarget.exists && preTarget.data()?.partnerCode) {
          partnerCodeUpper = String(preTarget.data()?.partnerCode).trim().toUpperCase();
          const pSnap = await adminDb
            .collection('partners')
            .where('partnerCode', '==', partnerCodeUpper)
            .limit(1)
            .get();
          if (!pSnap.empty) partnerDocId = pSnap.docs[0].id;
        }
      }

      await adminDb.runTransaction(async (tx) => {
        const paySnap = await tx.get(orderDocRef);
        const payData = paySnap.data() || {};
        if (payData.status === 'paid' || payData.status === 'captured') return;

        let expiryDateStr = computeStackedExpiry(durationDays);
        let targetSnap: FirebaseFirestore.DocumentSnapshot | null = null;
        let partnerSnap: FirebaseFirestore.DocumentSnapshot | null = null;

        if (targetRef) targetSnap = await tx.get(targetRef);
        const partnerRef = partnerDocId ? adminDb.collection('partners').doc(partnerDocId) : null;
        if (partnerRef) partnerSnap = await tx.get(partnerRef);

        if (targetRef && targetSnap && targetSnap.exists) {
          const targetData = targetSnap.data() || {};
          expiryDateStr = computeStackedExpiry(durationDays, targetData.planExpiresAt);

          const creditedOrders: string[] = Array.isArray(targetData.creditedOrderIds)
            ? targetData.creditedOrderIds
            : [];
          const isRenewal = creditedOrders.length > 0 || Boolean(targetData.partnerCommissionCredited);
          const shouldCreditPartner =
            !isRenewal &&
            Boolean(partnerRef && partnerSnap && partnerSnap.exists && partnerCodeUpper) &&
            !creditedOrders.includes(orderId);

          if (businessId) {
            tx.update(targetRef, {
              paymentStatus: 'paid',
              paymentId: paymentId || orderId,
              orderId,
              planId: planId || 'biz_standard',
              tier: isStandardDuration ? 'standard' : 'featured',
              verificationBadge: 'verified_business',
              status: 'published',
              planExpiresAt: expiryDateStr,
              paidAt: FieldValue.serverTimestamp(),
              ...(shouldCreditPartner
                ? { partnerCommissionCredited: true, creditedOrderIds: [...creditedOrders, orderId] }
                : {}),
            });
          } else if (professionalId) {
            tx.update(targetRef, {
              paymentStatus: 'paid',
              paymentId: paymentId || orderId,
              orderId,
              planId: planId || 'pro_standard',
              tier: isStandardDuration ? 'standard' : 'featured',
              verifiedProfessional: true,
              status: 'active',
              planExpiresAt: expiryDateStr,
              paidAt: FieldValue.serverTimestamp(),
              ...(shouldCreditPartner
                ? { partnerCommissionCredited: true, creditedOrderIds: [...creditedOrders, orderId] }
                : {}),
            });
          }

          tx.set(adminDb.collection('subscriptions').doc(orderId), {
            entityId: businessId || professionalId,
            entityName:
              payData.businessName ||
              targetData.name_en ||
              targetData.fullName ||
              (businessId ? 'Business Listing' : 'Professional Profile'),
            entityType: businessId ? 'business' : 'professional',
            userId: payData.userId || '',
            userEmail: payData.email || '',
            planId: planId || (businessId ? 'biz_standard' : 'pro_standard'),
            planName: payData.planName || 'Kurnool One Listing Plan',
            amount: Number(payData.amount || order.order_amount || 0),
            currency: 'INR',
            gateway: 'cashfree',
            startDate: getISTDateString(),
            expiresAt: expiryDateStr,
            paymentId: paymentId || orderId,
            transactionId: paymentId || orderId,
            orderId,
            partnerCode: partnerCodeUpper || '',
            isRenewal,
            status: 'active',
            customerPhone: payData.phone || '',
            userPhone: payData.phone || '',
            createdAt: FieldValue.serverTimestamp(),
          });

          if (shouldCreditPartner && partnerRef) {
            const commissionAmt = calculatePartnerCommission(
              businessId ? 'business' : 'professional',
              planId || targetData.planId || '',
              false
            );
            if (commissionAmt > 0) {
              tx.update(partnerRef, {
                pendingCommission: FieldValue.increment(commissionAmt),
                onboardedCount: FieldValue.increment(1),
                updatedAt: new Date().toISOString(),
              });
              tx.set(adminDb.collection('partner_ledger').doc(orderId), {
                partnerUid: partnerRef.id,
                partnerCode: partnerCodeUpper,
                entityType: businessId ? 'business' : 'professional',
                entityId: businessId || professionalId,
                entityName: targetData.name_en || targetData.fullName || payData.businessName || 'Listing',
                commissionType: 'initial',
                commissionAmount: commissionAmt,
                orderId,
                paymentId: paymentId || orderId,
                status: 'pending_payout',
                createdAt: FieldValue.serverTimestamp(),
              });
            }
          }
        }

        tx.update(orderDocRef, {
          status: 'paid',
          paymentId: paymentId || orderId,
          gateway: 'cashfree',
          expiresAt: expiryDateStr,
          verifiedVia: 'webhook',
          verifiedAt: FieldValue.serverTimestamp(),
        });
      });
    }

    return NextResponse.json({ status: 'ok', received: true });
  } catch (err) {
    console.error('Cashfree webhook error:', err);
    return NextResponse.json({ success: false, error: 'Webhook processing error' }, { status: 500 });
  }
}
