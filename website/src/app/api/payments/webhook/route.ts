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
    const signature = req.headers.get('x-razorpay-signature');
    // Strictly require dedicated webhook secret (no fallback to API key secret)
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!signature || !secret) {
      return NextResponse.json(
        { success: false, error: 'Webhook signature or secret missing' },
        { status: 400 }
      );
    }

    // Constant-time HMAC-SHA256 verification
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');

    const sigA = Buffer.from(expectedSignature, 'utf8');
    const sigB = Buffer.from(signature, 'utf8');
    if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
      console.error('Invalid Razorpay webhook signature');
      return NextResponse.json(
        { success: false, error: 'Invalid webhook signature' },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody);
    const event = String(payload.event || '');
    const adminDb = getAdminDb();

    // ─── PAYMENT FAILED ───────────────────────────────────────────────────────
    if (event === 'payment.failed') {
      const paymentEntity = payload.payload?.payment?.entity;
      const orderId = String(paymentEntity?.order_id || '').trim();
      if (orderId) {
        const payRef = adminDb.collection('payments').doc(orderId);
        const snap = await payRef.get();
        if (snap.exists && snap.data()?.status === 'created') {
          await payRef.update({
            status: 'failed',
            paymentId: String(paymentEntity?.id || ''),
            failureReason: String(paymentEntity?.error_description || 'Payment failed').slice(0, 200),
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
      }
      return NextResponse.json({ status: 'ok', received: true });
    }

    // ─── REFUND PROCESSED ─────────────────────────────────────────────────────
    if (event === 'refund.processed' || event === 'payment.refunded') {
      const paymentEntity = payload.payload?.payment?.entity;
      const orderId = String(paymentEntity?.order_id || '').trim();
      const paymentId = String(paymentEntity?.id || '').trim();
      if (orderId) {
        const payRef = adminDb.collection('payments').doc(orderId);
        const paySnap = await payRef.get();
        if (paySnap.exists) {
          const payData = paySnap.data() || {};
          await payRef.update({
            status: 'refunded',
            refundedAt: FieldValue.serverTimestamp(),
          });
          await adminDb.collection('subscriptions').doc(orderId).set(
            { status: 'refunded', updatedAt: FieldValue.serverTimestamp() },
            { merge: true }
          );
          if (payData.businessId) {
            const bizRef = adminDb.collection('businesses').doc(payData.businessId);
            const bizSnap = await bizRef.get();
            if (bizSnap.exists && bizSnap.data()?.paymentId === paymentId) {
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
            if (proSnap.exists && proSnap.data()?.paymentId === paymentId) {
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

    // ─── ORDER PAID / PAYMENT CAPTURED ────────────────────────────────────────
    if (event === 'order.paid' || event === 'payment.captured') {
      const paymentEntity = payload.payload?.payment?.entity;
      const orderId = String(paymentEntity?.order_id || '').trim();
      const paymentId = String(paymentEntity?.id || '').trim();
      const capturedAmountPaise = Number(paymentEntity?.amount || 0);

      if (!orderId) {
        return NextResponse.json({ status: 'ok', ignored: 'missing_order_id' });
      }

      // Resolve authoritative server payment document
      let orderDocRef = adminDb.collection('payments').doc(orderId);
      let preSnap = await orderDocRef.get();
      if (!preSnap.exists) {
        const legacyQuery = await adminDb
          .collection('payments')
          .where('orderId', '==', orderId)
          .limit(1)
          .get();
        if (legacyQuery.empty) {
          console.warn('Webhook ignored unknown orderId:', orderId);
          return NextResponse.json({ status: 'ok', ignored: 'unknown_order' });
        }
        orderDocRef = legacyQuery.docs[0].ref;
        preSnap = legacyQuery.docs[0];
      }

      const preData = preSnap.data() || {};
      const expectedPaise = Number(preData.amountPaise || Math.round(Number(preData.amount || 0) * 100));
      if (expectedPaise > 0 && capturedAmountPaise > 0 && capturedAmountPaise < expectedPaise) {
        console.error('Webhook amount mismatch:', { orderId, capturedAmountPaise, expectedPaise });
        return NextResponse.json({ success: false, error: 'Amount mismatch' }, { status: 400 });
      }

      const planId = String(preData.planId || '').trim();
      const isProPlan = preData.targetType === 'professional' || planId.startsWith('pro_');
      const businessId = isProPlan ? '' : String(preData.businessId || '').trim();
      const professionalId = isProPlan ? String(preData.professionalId || '').trim() : '';
      const isStdPlan = STANDARD_PLAN_IDS.has(planId);
      const durationDays = isStdPlan ? 180 : 365;

      const targetRef = businessId
        ? adminDb.collection('businesses').doc(businessId)
        : professionalId
        ? adminDb.collection('professionals').doc(professionalId)
        : null;

      let partnerDocId = '';
      let partnerCodeUpper = '';
      if (targetRef) {
        const preTarget = await targetRef.get();
        const pCode = preTarget.data()?.partnerCode;
        if (pCode) {
          partnerCodeUpper = String(pCode).trim().toUpperCase();
          const pSnap = await adminDb
            .collection('partners')
            .where('partnerCode', '==', partnerCodeUpper)
            .limit(1)
            .get();
          if (!pSnap.empty) partnerDocId = pSnap.docs[0].id;
        }
      }

      // Atomic transaction guarantees identical status & zero double-credit across verify + webhook
      await adminDb.runTransaction(async (tx) => {
        const orderSnap = await tx.get(orderDocRef);
        const payData = orderSnap.data() || {};
        if (payData.status === 'paid' || payData.status === 'captured') {
          return;
        }

        let expStr = computeStackedExpiry(durationDays);
        const targetSnap = targetRef ? await tx.get(targetRef) : null;
        const partnerRef = partnerDocId ? adminDb.collection('partners').doc(partnerDocId) : null;
        const partnerSnap = partnerRef ? await tx.get(partnerRef) : null;

        if (targetRef && targetSnap && targetSnap.exists) {
          const targetData = targetSnap.data() || {};
          expStr = computeStackedExpiry(durationDays, targetData.planExpiresAt);
          const creditedOrders: string[] = Array.isArray(targetData.creditedOrderIds)
            ? targetData.creditedOrderIds
            : [];
          const shouldCreditPartner =
            Boolean(partnerRef && partnerSnap && partnerSnap.exists && partnerCodeUpper) &&
            !creditedOrders.includes(orderId);

          if (businessId) {
            tx.update(targetRef, {
              paymentStatus: 'paid',
              status: 'published',
              planId: planId || 'biz_standard',
              tier: isStdPlan ? 'standard' : 'featured',
              verificationBadge: 'verified',
              planExpiresAt: expStr,
              paymentId,
              orderId,
              updatedAt: FieldValue.serverTimestamp(),
              ...(shouldCreditPartner
                ? {
                    partnerCommissionCredited: true,
                    creditedOrderIds: [...creditedOrders, orderId],
                  }
                : {}),
            });
          } else if (professionalId) {
            tx.update(targetRef, {
              paymentStatus: 'paid',
              status: 'active',
              planId: planId || 'pro_standard',
              tier: isStdPlan ? 'standard' : 'featured',
              verifiedProfessional: true,
              planExpiresAt: expStr,
              paymentId,
              orderId,
              updatedAt: FieldValue.serverTimestamp(),
              ...(shouldCreditPartner
                ? {
                    partnerCommissionCredited: true,
                    creditedOrderIds: [...creditedOrders, orderId],
                  }
                : {}),
            });
          }

          // Write deterministic subscriptions ledger so webhook-only captures appear in Admin Panel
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
            planName: businessId
              ? isStdPlan
                ? 'Standard Business (6 Months)'
                : 'Premium Featured Business (1 Year)'
              : isStdPlan
              ? 'Standard Professional (6 Months)'
              : 'Professional Elite (1 Year)',
            amount: Number(payData.amount || capturedAmountPaise / 100),
            currency: 'INR',
            startDate: new Date().toISOString().split('T')[0],
            expiresAt: expStr,
            paymentId,
            transactionId: paymentId,
            orderId,
            partnerCode: partnerCodeUpper || '',
            status: 'active',
            customerPhone: payData.phone || '',
            userPhone: payData.phone || '',
            createdAt: FieldValue.serverTimestamp(),
          });

          if (shouldCreditPartner && partnerRef) {
            const isRenewal = creditedOrders.length > 0 || Boolean(targetData.partnerCommissionCredited);
            const commissionAmt = calculatePartnerCommission(
              businessId ? 'business' : 'professional',
              planId || targetData.planId || '',
              isRenewal
            );
            tx.update(partnerRef, {
              pendingCommission: FieldValue.increment(commissionAmt),
              ...(isRenewal ? {} : { onboardedCount: FieldValue.increment(1) }),
              updatedAt: new Date().toISOString(),
            });
            tx.set(adminDb.collection('partner_ledger').doc(orderId), {
              partnerUid: partnerRef.id,
              partnerCode: partnerCodeUpper,
              entityType: businessId ? 'business' : 'professional',
              entityId: businessId || professionalId,
              entityName: targetData.name_en || targetData.fullName || payData.businessName || 'Listing',
              commissionType: isRenewal ? 'renewal' : 'initial',
              commissionAmount: commissionAmt,
              orderId,
              paymentId,
              status: 'pending_payout',
              createdAt: FieldValue.serverTimestamp(),
            });
          }
        }

        // Standardize status to 'paid' (same as /verify) for clean idempotency
        tx.update(orderDocRef, {
          status: 'paid',
          paymentId,
          expiresAt: expStr,
          webhookEvent: event,
          updatedAt: FieldValue.serverTimestamp(),
        });
      });
    }

    return NextResponse.json({ status: 'ok', received: true });
  } catch (error: any) {
    console.error('Razorpay webhook handler error:', error);
    return NextResponse.json(
      { success: false, error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}
