import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getAdminDb, FieldValue, calculatePartnerCommission } from '@/config/firebaseAdmin';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature');
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET;

    if (!signature || !secret) {
      return NextResponse.json(
        { success: false, error: 'Signature or secret missing' },
        { status: 400 }
      );
    }

    // Verify Razorpay HMAC SHA256 signature (constant-time)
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
    const event = payload.event;

    // Handle payment capture and order paid events
    if (event === 'order.paid' || event === 'payment.captured') {
      const adminDb = getAdminDb();
      const paymentEntity = payload.payload?.payment?.entity;
      const orderId = paymentEntity?.order_id;
      const paymentId = paymentEntity?.id;
      const notes = paymentEntity?.notes || {};
      const businessId = notes.businessId;
      const professionalId = notes.professionalId || notes.proId;
      const planIdFromNotes = notes.planId || '';
      const isStdPlan =
        planIdFromNotes === 'biz_standard' ||
        planIdFromNotes === 'pro_standard' ||
        planIdFromNotes === 'biz_monthly' ||
        planIdFromNotes === 'biz_half_yearly' ||
        planIdFromNotes === 'pro_monthly' ||
        planIdFromNotes === 'pro_half_yearly' ||
        planIdFromNotes === 'standard' ||
        planIdFromNotes === 'verified' ||
        planIdFromNotes === 'monthly' ||
        planIdFromNotes === 'half_yearly';

      // Idempotency guard: if this order was already marked paid, skip duplicate activation
      if (orderId) {
        const existingPay = await adminDb
          .collection('payments')
          .where('orderId', '==', orderId)
          .limit(1)
          .get();
        if (!existingPay.empty && existingPay.docs[0].data()?.status === 'paid') {
          return NextResponse.json({ success: true, alreadyProcessed: true });
        }
      }
      const durationDays = isStdPlan ? 180 : 365;
      const computeStackedExpiry = (existingExpiry?: string): string => {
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
      };

      if (businessId) {
        try {
          const bizRef = adminDb.collection('businesses').doc(businessId);
          const existingBiz = await bizRef.get();
          const expStr = computeStackedExpiry(existingBiz.data()?.planExpiresAt);
          await bizRef.update({
            paymentStatus: 'paid',
            status: 'published',
            tier: isStdPlan ? 'standard' : 'featured',
            verificationBadge: 'verified_business',
            planExpiresAt: expStr,
            paymentId: paymentId || '',
            orderId: orderId || '',
            updatedAt: FieldValue.serverTimestamp(),
          });

          // Credit partner commission via webhook (Option A tiered rates)
          try {
            const bizSnap = await bizRef.get();
            const bizData = bizSnap.data();
            const pCode = bizData?.partnerCode;
            const creditedOrders: string[] = Array.isArray(bizData?.creditedOrderIds) ? bizData.creditedOrderIds : [];
            const orderKey = orderId || paymentId || '';
            if (pCode && orderKey && !creditedOrders.includes(orderKey)) {
              const partSnap = await adminDb
                .collection('partners')
                .where('partnerCode', '==', String(pCode).toUpperCase())
                .limit(1)
                .get();
              if (!partSnap.empty) {
                const partnerDoc = partSnap.docs[0];
                const isRenewal = creditedOrders.length > 0 || !!bizData?.partnerCommissionCredited;
                const commissionAmt = calculatePartnerCommission('business', notes.planId || bizData?.planId || '', isRenewal);
                await adminDb.collection('partners').doc(partnerDoc.id).update({
                  pendingCommission: FieldValue.increment(commissionAmt),
                  ...(isRenewal ? {} : { onboardedCount: FieldValue.increment(1) }),
                  updatedAt: new Date().toISOString(),
                });
                await adminDb.collection('partner_ledger').add({
                  partnerUid: partnerDoc.id,
                  partnerCode: String(pCode).toUpperCase(),
                  entityType: 'business',
                  entityId: businessId,
                  entityName: bizData?.name_en || 'Business Listing',
                  commissionType: isRenewal ? 'renewal' : 'initial',
                  commissionAmount: commissionAmt,
                  orderId: orderId || '',
                  paymentId: paymentId || '',
                  status: 'pending_payout',
                  createdAt: FieldValue.serverTimestamp(),
                });
                await bizRef.update({
                  partnerCommissionCredited: true,
                  creditedOrderIds: [...creditedOrders, orderKey],
                });
              }
            }
          } catch (partnerErr) {
            console.warn('Webhook partner commission credit warning:', partnerErr);
          }
        } catch (bizErr) {
          console.error('Failed to update business status via webhook:', bizErr);
        }
      }

      if (professionalId) {
        try {
          const proRef = adminDb.collection('professionals').doc(professionalId);
          const existingPro = await proRef.get();
          const expStr = computeStackedExpiry(existingPro.data()?.planExpiresAt);
          await proRef.update({
            paymentStatus: 'paid',
            status: 'active',
            tier: isStdPlan ? 'standard' : 'featured',
            verifiedProfessional: true,
            planExpiresAt: expStr,
            paymentId: paymentId || '',
            orderId: orderId || '',
            updatedAt: FieldValue.serverTimestamp(),
          });

          // Credit partner commission via webhook for professionals (Option A tiered rates)
          try {
            const proSnap = await proRef.get();
            const proData = proSnap.data();
            const pCode = proData?.partnerCode;
            const creditedOrders: string[] = Array.isArray(proData?.creditedOrderIds) ? proData.creditedOrderIds : [];
            const orderKey = orderId || paymentId || '';
            if (pCode && orderKey && !creditedOrders.includes(orderKey)) {
              const partSnap = await adminDb
                .collection('partners')
                .where('partnerCode', '==', String(pCode).toUpperCase())
                .limit(1)
                .get();
              if (!partSnap.empty) {
                const partnerDoc = partSnap.docs[0];
                const isRenewal = creditedOrders.length > 0 || !!proData?.partnerCommissionCredited;
                const commissionAmt = calculatePartnerCommission('professional', notes.planId || proData?.planId || '', isRenewal);
                await adminDb.collection('partners').doc(partnerDoc.id).update({
                  pendingCommission: FieldValue.increment(commissionAmt),
                  ...(isRenewal ? {} : { onboardedCount: FieldValue.increment(1) }),
                  updatedAt: new Date().toISOString(),
                });
                await adminDb.collection('partner_ledger').add({
                  partnerUid: partnerDoc.id,
                  partnerCode: String(pCode).toUpperCase(),
                  entityType: 'professional',
                  entityId: professionalId,
                  entityName: proData?.fullName || 'Professional Profile',
                  commissionType: isRenewal ? 'renewal' : 'initial',
                  commissionAmount: commissionAmt,
                  orderId: orderId || '',
                  paymentId: paymentId || '',
                  status: 'pending_payout',
                  createdAt: FieldValue.serverTimestamp(),
                });
                await proRef.update({
                  partnerCommissionCredited: true,
                  creditedOrderIds: [...creditedOrders, orderKey],
                });
              }
            }
          } catch (partnerErr) {
            console.warn('Webhook pro partner commission credit warning:', partnerErr);
          }
        } catch (proErr) {
          console.error('Failed to update professional status via webhook:', proErr);
        }
      }

      // Update payment record in Firestore
      if (orderId) {
        try {
          const snap = await adminDb
            .collection('payments')
            .where('orderId', '==', orderId)
            .limit(1)
            .get();
          if (!snap.empty) {
            await snap.docs[0].ref.update({
              status: 'captured',
              paymentId: paymentId || '',
              updatedAt: FieldValue.serverTimestamp(),
            });
          }
        } catch (payErr) {
          console.error('Failed to update payment record via webhook:', payErr);
        }
      }
    }

    return NextResponse.json({ status: 'ok', received: true });
  } catch (error: any) {
    console.error('Razorpay webhook handler error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Webhook processing failed' },
      { status: 500 }
    );
  }
}
