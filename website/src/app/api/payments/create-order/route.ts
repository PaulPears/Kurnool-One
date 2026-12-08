import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { getAdminAuth, getAdminDb, FieldValue } from '@/config/firebaseAdmin';

const PLAN_PRICES: Record<string, { amount: number; name: string; targetType: 'business' | 'professional' }> = {
  // Primary Business Plans (synced with Mobile & Web UI)
  biz_standard: { amount: 39900, name: 'Kurnool One Business Listing — 6 months — ₹399', targetType: 'business' },
  biz_premium: { amount: 99900, name: 'Kurnool One Business Listing — 1 year — ₹999', targetType: 'business' },

  // Primary Professional Plans (synced with Mobile & Web UI: ₹199 / ₹499)
  pro_standard: { amount: 19900, name: 'Kurnool One Professional Listing — 6 months — ₹199', targetType: 'professional' },
  pro_premium: { amount: 49900, name: 'Kurnool One Professional Listing — 1 year — ₹499', targetType: 'professional' },
  pro_elite: { amount: 49900, name: 'Kurnool One Professional Listing — 1 year — ₹499', targetType: 'professional' },

  // Backward compatibility mappings
  biz_monthly: { amount: 39900, name: 'Kurnool One Business Listing — 6 months — ₹399', targetType: 'business' },
  biz_half_yearly: { amount: 39900, name: 'Kurnool One Business Listing — 6 months — ₹399', targetType: 'business' },
  biz_yearly: { amount: 99900, name: 'Kurnool One Business Listing — 1 year — ₹999', targetType: 'business' },
  pro_monthly: { amount: 19900, name: 'Kurnool One Professional Listing — 6 months — ₹199', targetType: 'professional' },
  pro_half_yearly: { amount: 19900, name: 'Kurnool One Professional Listing — 6 months — ₹199', targetType: 'professional' },
  pro_yearly: { amount: 49900, name: 'Kurnool One Professional Listing — 1 year — ₹499', targetType: 'professional' },
  monthly: { amount: 39900, name: 'Kurnool One Business Listing — 6 months — ₹399', targetType: 'business' },
  half_yearly: { amount: 39900, name: 'Kurnool One Business Listing — 6 months — ₹399', targetType: 'business' },
  yearly: { amount: 99900, name: 'Kurnool One Business Listing — 1 year — ₹999', targetType: 'business' },
  standard: { amount: 39900, name: 'Kurnool One Business Listing — 6 months — ₹399', targetType: 'business' },
  verified: { amount: 39900, name: 'Kurnool One Business Listing — 6 months — ₹399', targetType: 'business' },
  premium: { amount: 99900, name: 'Kurnool One Business Listing — 1 year — ₹999', targetType: 'business' },
};

// Sliding-window rate limiter per authenticated UID (prevents order creation spam)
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
    // Verify authenticated Firebase user to prevent anonymous bot order spam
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
    const resolvedEntityName = String(businessName || fullName || entityName || '').trim();
    const targetProId = String(professionalId || proId || '').trim();
    const targetBizId = String(businessId || '').trim();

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

    const plan = PLAN_PRICES[planId];

    // Prevent cross-entity plan price arbitrage (e.g., applying ₹199 Pro plan to a ₹399 Business)
    if (targetBizId && plan.targetType !== 'business') {
      return NextResponse.json(
        { success: false, error: 'Selected plan is only valid for professional profiles.' },
        { status: 400 }
      );
    }
    if (targetProId && plan.targetType !== 'professional') {
      return NextResponse.json(
        { success: false, error: 'Selected plan is only valid for business listings.' },
        { status: 400 }
      );
    }

    // Strict ownership verification (fail closed when listing ID is provided)
    if (targetBizId) {
      const bizSnap = await adminDb.collection('businesses').doc(targetBizId).get();
      if (!bizSnap.exists) {
        return NextResponse.json(
          { success: false, error: 'Business listing not found.' },
          { status: 404 }
        );
      }
      const bizOwner = bizSnap.data()?.ownerUid;
      if (!bizOwner || bizOwner !== decoded.uid) {
        return NextResponse.json(
          { success: false, error: 'You do not have permission to pay for this business.' },
          { status: 403 }
        );
      }
    }
    if (targetProId) {
      const proSnap = await adminDb.collection('professionals').doc(targetProId).get();
      if (!proSnap.exists) {
        return NextResponse.json(
          { success: false, error: 'Professional profile not found.' },
          { status: 404 }
        );
      }
      const proData = proSnap.data();
      const proOwner = proData?.userId || proData?.ownerUid;
      if (!proOwner || proOwner !== decoded.uid) {
        return NextResponse.json(
          { success: false, error: 'You do not have permission to pay for this profile.' },
          { status: 403 }
        );
      }
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      console.error('Razorpay API keys missing in environment variables');
      return NextResponse.json(
        { success: false, error: 'Payment gateway configuration error. Please contact support.' },
        { status: 500 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const entityRef = targetBizId || targetProId || '';
    const safeName = resolvedEntityName.slice(0, 120);
    const safePhone = String(phone || '').trim().slice(0, 20);
    const safeEmail = String(email || decoded.email || '').trim().slice(0, 120);

    const order = await razorpay.orders.create({
      amount: plan.amount,
      currency: 'INR',
      receipt: `rcpt_${entityRef ? entityRef.slice(-8) : Date.now().toString().slice(-8)}`,
      notes: {
        businessId: targetBizId,
        professionalId: targetProId,
        businessName: safeName,
        planId: planId,
        targetType: plan.targetType,
        userId: decoded.uid,
      },
    });
    const orderId = order.id;

    // Record order initiation in Firestore via Admin SDK (authoritative server record)
    await adminDb.collection('payments').doc(orderId).set({
      orderId,
      userId: decoded.uid,
      businessId: targetBizId,
      professionalId: targetProId,
      businessName: safeName,
      planId,
      targetType: plan.targetType,
      planName: plan.name,
      amount: plan.amount / 100,
      amountPaise: plan.amount,
      currency: 'INR',
      status: 'created',
      phone: safePhone,
      email: safeEmail,
      createdAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      orderId,
      amount: plan.amount,
      currency: 'INR',
      keyId,
      planName: plan.name,
    });
  } catch (error: any) {
    console.error('create-order error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create payment order. Please try again.' },
      { status: 500 }
    );
  }
}
