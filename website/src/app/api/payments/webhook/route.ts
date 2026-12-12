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

    // ─── REFUND SUCCESS ───────────────────────────────────────────────────────
    if (eventType === 'REFUND_STATUS_WEBHOOK' && String(refund.refund_status || '').toUpperCase() === 'SUCCESS') {
      if (orderId) {
        const payRef = adminDb.collection('payments').doc(orderId);
        const paySnap = await payRef.get();
        if (paySnap.exists) {
          const payData = paySnap.data() || {};
          await payRef.update({
            status: 'refunded',
            refundId: String(refund.cf_refund_id || ''),
            refundedAt: FieldValue.serverTimestamp(),
          });
          await adminDb.collection('subscriptions').doc(orderId).set(
            { status: 'refunded', updatedAt: FieldValue.serverTimestamp() },
            { merge: true }
          );
          // Reverse partner commission if this refunded order credited a partner
          const ledgerRef = adminDb.collection('partner_ledger').doc(orderId);
          const ledgerSnap = await ledgerRef.get();
          if (ledgerSnap.exists) {
            const ledgerData = ledgerSnap.data() || {};
            const commAmt = Number(ledgerData.commissionAmount || 0);
            if (ledgerData.status !== 'reversed' && ledgerData.partnerUid && commAmt > 0) {
              await ledgerRef.update({
                status: 'reversed',
                reversedAt: FieldValue.serverTimestamp(),
              });
              await adminDb.collection('partners').doc(String(ledgerData.partnerUid)).update({
                pendingCommission: FieldValue.increment(-commAmt),
                onboardedCount: FieldValue.increment(-1),
                updatedAt: FieldValue.serverTimestamp(),
              });
            }
          }
          if (payData.businessId) {
            const bizRef = adminDb.collection('businesses').doc(payData.businessId);
            const bizSnap = await bizRef.get();
            if (bizSnap.exists && bizSnap.data()?.orderId === orderId) {
              await bizRef.update({
                paymentStatus: 'refunded',
                tier: 'free',
                planId: 'free',
                planExpiresAt: '',
                verificationBadge: 'none',
                updatedAt: FieldValue.serverTimestamp(),
              });
            }
          } else if (payData.professionalId) {
            const proRef = adminDb.collection('professionals').doc(payData.professionalId);
            const proSnap = await proRef.get();
            if (proSnap.exists && proSnap.data()?.orderId === orderId) {
              await proRef.update({
                paymentStatus: 'refunded',
                tier: 'free',
                planId: 'free',
                planExpiresAt: '',
                verifiedProfessional: false,
                updatedAt: FieldValue.serverTimestamp(),
              });
            }
          }
        }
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

      const planId = String(prePayData.planId || order.order_tags?.planId || '').trim();
      const businessId = String(prePayData.businessId || order.order_tags?.businessId || '').trim();
      const professionalId = String(prePayData.professionalId || order.order_tags?.professionalId || '').trim();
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
            startDate: new Date().toISOString().split('T')[0],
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
