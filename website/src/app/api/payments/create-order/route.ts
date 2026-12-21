import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getAdminAuth, getAdminDb, FieldValue } from '@/config/firebaseAdmin';

const CASHFREE_API_VERSION = '2023-08-01';

// Authoritative INR Rupee amounts (Cashfree PG uses Rupees, NOT paise)
const PLAN_PRICES: Record<string, { amount: number; name: string; targetType: 'business' | 'professional' }> = {
  // Primary Business Plans
  biz_standard: { amount: 399, name: 'Kurnool One Business Listing — 6 months — ₹399', targetType: 'business' },
  biz_premium: { amount: 999, name: 'Kurnool One Business Listing — 1 year — ₹999', targetType: 'business' },

  // Primary Professional Plans
  pro_standard: { amount: 199, name: 'Kurnool One Professional Listing — 6 months — ₹199', targetType: 'professional' },
  pro_premium: { amount: 499, name: 'Kurnool One Professional Listing — 1 year — ₹499', targetType: 'professional' },
  pro_elite: { amount: 499, name: 'Kurnool One Professional Listing — 1 year — ₹499', targetType: 'professional' },

  // Backward compatibility mappings
  biz_monthly: { amount: 399, name: 'Kurnool One Business Listing — 6 months — ₹399', targetType: 'business' },
  biz_half_yearly: { amount: 399, name: 'Kurnool One Business Listing — 6 months — ₹399', targetType: 'business' },
  biz_yearly: { amount: 999, name: 'Kurnool One Business Listing — 1 year — ₹999', targetType: 'business' },
  pro_monthly: { amount: 199, name: 'Kurnool One Professional Listing — 6 months — ₹199', targetType: 'professional' },
  pro_half_yearly: { amount: 199, name: 'Kurnool One Professional Listing — 6 months — ₹199', targetType: 'professional' },
  pro_yearly: { amount: 499, name: 'Kurnool One Professional Listing — 1 year — ₹499', targetType: 'professional' },
  monthly: { amount: 399, name: 'Kurnool One Business Listing — 6 months — ₹399', targetType: 'business' },
  half_yearly: { amount: 399, name: 'Kurnool One Business Listing — 6 months — ₹399', targetType: 'business' },
  yearly: { amount: 999, name: 'Kurnool One Business Listing — 1 year — ₹999', targetType: 'business' },
  standard: { amount: 399, name: 'Kurnool One Business Listing — 6 months — ₹399', targetType: 'business' },
  verified: { amount: 399, name: 'Kurnool One Business Listing — 6 months — ₹399', targetType: 'business' },
  premium: { amount: 999, name: 'Kurnool One Business Listing — 1 year — ₹999', targetType: 'business' },
};

const uidOrderHits = new Map<string, { count: number; resetAt: number }>();
function isOrderRateLimited(uid: string): boolean {
  const now = Date.now();
  const entry = uidOrderHits.get(uid);
  if (!entry || now > entry.resetAt) {
    uidOrderHits.set(uid, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 12;
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!idToken) {
      return NextResponse.json(
        { success: false, error: 'Authentication required to initiate payment.' },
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
        { success: false, error: 'Invalid or expired session. Please sign in again.' },
        { status: 401 }
      );
    }

    if (isOrderRateLimited(decoded.uid)) {
      return NextResponse.json(
        { success: false, error: 'Too many payment attempts. Please wait a minute and try again.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { planId, businessId, professionalId, proId, businessName, fullName, entityName, phone, email } = body;
    const targetProId = String(professionalId || proId || '').trim();
    const targetBizId = String(businessId || '').trim();
    const resolvedEntityName = String(businessName || fullName || entityName || 'Kurnool One Customer').trim();

    if (!planId || !PLAN_PRICES[planId]) {
      return NextResponse.json(
        { success: false, error: 'Invalid plan selected' },
        { status: 400 }
      );
    }

    if (targetBizId && targetProId) {
      return NextResponse.json(
        { success: false, error: 'Specify either a business or a professional listing, not both.' },
        { status: 400 }
      );
    }

    if (!targetBizId && !targetProId) {
      return NextResponse.json(
        { success: false, error: 'A business or professional listing ID is required for payment.' },
        { status: 400 }
      );
    }

    const plan = PLAN_PRICES[planId];

    if (plan.targetType === 'business' && !targetBizId) {
      return NextResponse.json(
        { success: false, error: 'Selected plan is for Business listings only.' },
        { status: 400 }
      );
    }
    if (plan.targetType === 'professional' && !targetProId) {
      return NextResponse.json(
        { success: false, error: 'Selected plan is for Professional listings only.' },
        { status: 400 }
      );
    }

    // Verify ownership of target listing & fetch fallback phone if needed
    let listingPhone = '';
    if (targetBizId) {
      const bizSnap = await adminDb.collection('businesses').doc(targetBizId).get();
      if (!bizSnap.exists) {
        return NextResponse.json({ success: false, error: 'Business listing not found.' }, { status: 404 });
      }
      const bizData = bizSnap.data() || {};
      const ownerUid = bizData.ownerUid || bizData.userId;
      if (!ownerUid || ownerUid !== decoded.uid) {
        return NextResponse.json({ success: false, error: 'Forbidden: listing belongs to another account.' }, { status: 403 });
      }
      listingPhone = String(bizData.phone || bizData.whatsapp || '');
    } else if (targetProId) {
      const proSnap = await adminDb.collection('professionals').doc(targetProId).get();
      if (!proSnap.exists) {
        return NextResponse.json({ success: false, error: 'Professional listing not found.' }, { status: 404 });
      }
      const proData = proSnap.data() || {};
      const ownerUid = proData.userId || proData.ownerUid;
      if (!ownerUid || ownerUid !== decoded.uid) {
        return NextResponse.json({ success: false, error: 'Forbidden: listing belongs to another account.' }, { status: 403 });
      }
      listingPhone = String(proData.phone || proData.whatsapp || '');
    }

    const appId = (process.env.CASHFREE_APP_ID || '').trim();
    const secretKey = (process.env.CASHFREE_SECRET_KEY || '').trim();
    const cfEnv = (process.env.CASHFREE_ENV || 'sandbox').trim().toLowerCase() === 'production'
      ? 'production'
      : 'sandbox';

    if (!appId || !secretKey) {
      console.error('CASHFREE_APP_ID or CASHFREE_SECRET_KEY is not configured on server');
      return NextResponse.json(
        { success: false, error: 'Payment gateway is not configured yet. Please contact support.' },
        { status: 500 }
      );
    }

    const rawPhone = String(phone || listingPhone || decoded.phone_number || '').replace(/\D/g, '').slice(-10);
    const customerPhone = rawPhone.length === 10 ? rawPhone : '9999999999';
    const customerEmail = String(email || decoded.email || 'kurnoolone1@gmail.com').trim().slice(0, 120);
    const safeName = resolvedEntityName.replace(/[^a-zA-Z0-9 ._-]/g, '').trim().slice(0, 80) || 'Kurnool One User';
    const orderId = `kone_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const baseUrl = cfEnv === 'production' ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg';

    const cfRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-version': CASHFREE_API_VERSION,
        'x-client-id': appId,
        'x-client-secret': secretKey,
      },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: plan.amount,
        order_currency: 'INR',
        customer_details: {
          customer_id: decoded.uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 45) || `usr_${Date.now()}`,
          customer_name: safeName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
        },
        order_meta: {
          return_url: `https://kurnoolone.com/checkout?order_id=${encodeURIComponent(orderId)}`,
          notify_url: 'https://kurnoolone.com/api/payments/webhook',
        },
        order_note: plan.name,
        order_tags: {
          planId: String(planId),
          targetType: plan.targetType,
          userId: decoded.uid,
          ...(targetBizId ? { businessId: targetBizId } : {}),
          ...(targetProId ? { professionalId: targetProId } : {}),
        },
      }),
    });

    const cfData = await cfRes.json().catch(() => ({}));
    if (!cfRes.ok || !cfData?.payment_session_id) {
      console.error('Cashfree create-order failed:', cfRes.status, cfData);
      return NextResponse.json(
        { success: false, error: cfData?.message || 'Failed to initialize payment order. Please try again.' },
        { status: 502 }
      );
    }

    // Record authoritative order initiation in Firestore
    await adminDb.collection('payments').doc(orderId).set({
      orderId,
      cfOrderId: String(cfData.cf_order_id || ''),
      gateway: 'cashfree',
      environment: cfEnv,
      userId: decoded.uid,
      businessId: targetBizId,
      professionalId: targetProId,
      businessName: resolvedEntityName.slice(0, 120),
      planId,
      planName: plan.name,
      targetType: plan.targetType,
      amount: plan.amount,
      currency: 'INR',
      phone: customerPhone,
      email: customerEmail,
      status: 'created',
      createdAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      orderId,
      paymentSessionId: cfData.payment_session_id,
      mode: cfEnv,
      amount: plan.amount,
      currency: 'INR',
      planName: plan.name,
    });
  } catch (error: any) {
    console.error('Cashfree create-order error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create payment order. Please try again.' },
      { status: 500 }
    );
  }
}
