import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getAdminDb, FieldValue, calculatePartnerCommission } from '@/config/firebaseAdmin';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const resolvedOrderId = body.razorpay_order_id || body.orderId || '';
    const resolvedPaymentId = body.razorpay_payment_id || body.paymentId || '';
    const resolvedSignature = body.razorpay_signature || body.signature || '';
    const {
      businessId,
      professionalId,
      proId,
      planId,
    } = body;

    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    // Strict fail-closed signature verification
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

    const generatedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${resolvedOrderId}|${resolvedPaymentId}`)
      .digest('hex');

    const sigBufA = Buffer.from(generatedSignature, 'utf8');
    const sigBufB = Buffer.from(String(resolvedSignature), 'utf8');
    if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
      return NextResponse.json(
        { success: false, error: 'Cryptographic signature verification failed' },
        { status: 400 }
      );
    }

    const adminDb = getAdminDb();

    // Look up authoritative server-created order record to prevent replay / plan tampering
    let serverOrderDoc: FirebaseFirestore.QueryDocumentSnapshot | null = null;
    let resolvedBusinessId = businessId || '';
    let resolvedProId = professionalId || proId || '';
    let resolvedPlanId = planId || '';
    let orderAmountInr = 0;
    let orderPhone = '';
    let orderEntityName = '';

    try {
      const paySnap = await adminDb
        .collection('payments')
        .where('orderId', '==', resolvedOrderId)
        .limit(1)
        .get();
      if (paySnap.empty) {
        return NextResponse.json(
          { success: false, error: 'Authoritative payment order record not found.' },
          { status: 400 }
        );
      }

      serverOrderDoc = paySnap.docs[0];
      const payData = serverOrderDoc.data();
      if (payData.status === 'paid') {
        return NextResponse.json({
          success: true,
          alreadyVerified: true,
          message: 'Payment was already verified.',
        });
      }
      if (payData.businessId) resolvedBusinessId = payData.businessId;
      if (payData.professionalId) resolvedProId = payData.professionalId;
      if (payData.planId) resolvedPlanId = payData.planId;
      orderAmountInr = Number(payData.amount || 0);
      orderPhone = payData.phone || '';
      orderEntityName = payData.businessName || '';
    } catch (lookupErr) {
      console.error('Payment order lookup error:', lookupErr);
      return NextResponse.json(
        { success: false, error: 'Unable to verify payment order record.' },
        { status: 500 }
      );
    }

    const isStandardDuration =
      resolvedPlanId === 'biz_standard' ||
      resolvedPlanId === 'pro_standard' ||
      resolvedPlanId === 'biz_monthly' ||
      resolvedPlanId === 'biz_half_yearly' ||
      resolvedPlanId === 'pro_monthly' ||
      resolvedPlanId === 'pro_half_yearly' ||
      resolvedPlanId === 'standard' ||
      resolvedPlanId === 'verified' ||
      resolvedPlanId === 'half_yearly' ||
      resolvedPlanId === 'monthly';
    const durationDays = isStandardDuration ? 180 : 365;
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

    const activePayId = resolvedPaymentId || `pay_${Date.now()}`;

    // 1. Update business document in Firestore (stacks remaining days on early renewal)
    if (resolvedBusinessId) {
      try {
        const bizRef = adminDb.collection('businesses').doc(resolvedBusinessId);
        const existingBizSnap = await bizRef.get();
        const expiryDateStr = computeStackedExpiry(existingBizSnap.data()?.planExpiresAt);
        await bizRef.update({
          paymentStatus: 'paid',
          paymentId: activePayId,
          orderId: resolvedOrderId,
          planId: resolvedPlanId || 'biz_standard',
          tier: isStandardDuration ? 'standard' : 'featured',
          verificationBadge: 'verified_business',
          status: 'published',
          planExpiresAt: expiryDateStr,
          paidAt: FieldValue.serverTimestamp(),
        });

        // Write to subscriptions ledger so online payments appear in Admin Panel
        try {
          await adminDb.collection('subscriptions').add({
            entityId: resolvedBusinessId,
            entityName: orderEntityName || 'Business Listing',
            entityType: 'business',
            planId: resolvedPlanId || 'biz_standard',
            planName: isStandardDuration ? 'Standard Business (6 Months)' : 'Premium Featured Business (1 Year)',
            amount: orderAmountInr || (isStandardDuration ? 399 : 999),
            currency: 'INR',
            startDate: new Date().toISOString().split('T')[0],
            expiresAt: expiryDateStr,
            paymentId: activePayId,
            transactionId: activePayId,
            orderId: resolvedOrderId,
            status: 'active',
            customerPhone: orderPhone,
            userPhone: orderPhone,
            createdAt: FieldValue.serverTimestamp(),
          });
        } catch (subErr) {
          console.warn('Failed to write business subscription ledger:', subErr);
        }

        // Credit partner commission (Option A tiered rates) using creditedOrderIds[] idempotency
        try {
          const bizSnap = await bizRef.get();
          const bizData = bizSnap.data();
          const pCode = bizData?.partnerCode;
          const creditedOrders: string[] = Array.isArray(bizData?.creditedOrderIds) ? bizData.creditedOrderIds : [];
          const orderKey = resolvedOrderId || activePayId;
          if (pCode && orderKey && !creditedOrders.includes(orderKey)) {
            const partSnap = await adminDb
              .collection('partners')
              .where('partnerCode', '==', String(pCode).toUpperCase())
              .limit(1)
              .get();
            if (!partSnap.empty) {
              const partnerDoc = partSnap.docs[0];
              const isRenewal = creditedOrders.length > 0 || !!bizData?.partnerCommissionCredited;
              const commissionAmt = calculatePartnerCommission('business', resolvedPlanId || bizData?.planId || '', isRenewal);
              await adminDb.collection('partners').doc(partnerDoc.id).update({
                pendingCommission: FieldValue.increment(commissionAmt),
                ...(isRenewal ? {} : { onboardedCount: FieldValue.increment(1) }),
                updatedAt: new Date().toISOString(),
              });
              await adminDb.collection('partner_ledger').add({
                partnerUid: partnerDoc.id,
                partnerCode: String(pCode).toUpperCase(),
                entityType: 'business',
                entityId: resolvedBusinessId,
                entityName: bizData?.name_en || 'Business Listing',
                commissionType: isRenewal ? 'renewal' : 'initial',
                commissionAmount: commissionAmt,
                orderId: resolvedOrderId,
                paymentId: activePayId,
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
          console.warn('Failed to credit partner commission for business:', partnerErr);
        }
      } catch (bizErr) {
        console.warn('Failed to update business doc:', bizErr);
      }
    }

    // 2. Update professional document in Firestore (stacks remaining days on early renewal)
    const targetProId = resolvedProId;
    if (targetProId) {
      try {
        const proRef = adminDb.collection('professionals').doc(targetProId);
        const existingProSnap = await proRef.get();
        const expiryDateStr = computeStackedExpiry(existingProSnap.data()?.planExpiresAt);
        await proRef.update({
          paymentStatus: 'paid',
          paymentId: activePayId,
          orderId: resolvedOrderId,
          planId: resolvedPlanId || 'pro_standard',
          tier: isStandardDuration ? 'standard' : 'featured',
          verifiedProfessional: true,
          status: 'active',
          planExpiresAt: expiryDateStr,
          paidAt: FieldValue.serverTimestamp(),
        });

        // Write to subscriptions ledger so online pro payments appear in Admin Panel
        try {
          await adminDb.collection('subscriptions').add({
            entityId: targetProId,
            entityName: orderEntityName || 'Professional Profile',
            entityType: 'professional',
            planId: resolvedPlanId || 'pro_standard',
            planName: isStandardDuration ? 'Standard Professional (6 Months)' : 'Professional Elite (1 Year)',
            amount: orderAmountInr || (isStandardDuration ? 199 : 499),
            currency: 'INR',
            startDate: new Date().toISOString().split('T')[0],
            expiresAt: expiryDateStr,
            paymentId: activePayId,
            transactionId: activePayId,
            orderId: resolvedOrderId,
            status: 'active',
            customerPhone: orderPhone,
            userPhone: orderPhone,
            createdAt: FieldValue.serverTimestamp(),
          });
        } catch (subErr) {
          console.warn('Failed to write pro subscription ledger:', subErr);
        }

        // Credit partner commission (Option A tiered rates)
        try {
          const proSnap = await proRef.get();
          const proData = proSnap.data();
          const pCode = proData?.partnerCode;
          const creditedOrders: string[] = Array.isArray(proData?.creditedOrderIds) ? proData.creditedOrderIds : [];
          const orderKey = resolvedOrderId || activePayId;
          if (pCode && orderKey && !creditedOrders.includes(orderKey)) {
            const partSnap = await adminDb
              .collection('partners')
              .where('partnerCode', '==', String(pCode).toUpperCase())
              .limit(1)
              .get();
            if (!partSnap.empty) {
              const partnerDoc = partSnap.docs[0];
              const isRenewal = creditedOrders.length > 0 || !!proData?.partnerCommissionCredited;
              const commissionAmt = calculatePartnerCommission('professional', resolvedPlanId || proData?.planId || '', isRenewal);
              await adminDb.collection('partners').doc(partnerDoc.id).update({
                pendingCommission: FieldValue.increment(commissionAmt),
                ...(isRenewal ? {} : { onboardedCount: FieldValue.increment(1) }),
                updatedAt: new Date().toISOString(),
              });
              await adminDb.collection('partner_ledger').add({
                partnerUid: partnerDoc.id,
                partnerCode: String(pCode).toUpperCase(),
                entityType: 'professional',
                entityId: targetProId,
                entityName: proData?.fullName || proData?.name_en || 'Professional Profile',
                commissionType: isRenewal ? 'renewal' : 'initial',
                commissionAmount: commissionAmt,
                orderId: resolvedOrderId,
                paymentId: activePayId,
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
          console.warn('Failed to credit partner commission for pro:', partnerErr);
        }
      } catch (proErr) {
        console.warn('Failed to update professional doc:', proErr);
      }
    }

    // Update payments audit record
    try {
      if (serverOrderDoc) {
        await serverOrderDoc.ref.update({
          status: 'paid',
          paymentId: resolvedPaymentId || `pay_${Date.now()}`,
          signature: resolvedSignature || 'verified_paid',
          verifiedAt: FieldValue.serverTimestamp(),
        });
      }
    } catch (payErr) {
      console.warn('Failed to update payment log:', payErr);
    }

    return NextResponse.json({
      success: true,
      message: 'Payment verified successfully and listing activated!',
      businessId: resolvedBusinessId,
      professionalId: resolvedProId,
      planId: resolvedPlanId,
      expiresAt: computeStackedExpiry(),
    });
  } catch (error: any) {
    console.error('verify payment error:', error);
    return NextResponse.json(
      { success: false, error: 'Payment verification failed' },
      { status: 500 }
    );
  }
}
