import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { getAuth } from 'firebase-admin/auth';
import { getAdminDb, FieldValue } from '@/config/firebaseAdmin';

const PLAN_PRICES: Record<string, { amount: number; name: string }> = {
  // Primary Business Plans (synced with Mobile & Web UI)
  biz_standard: { amount: 39900, name: 'Standard Business Listing (6 Months - ₹399)' },
  biz_premium: { amount: 99900, name: 'Premium Featured Business (1 Year - ₹999)' },

  // Primary Professional Plans (synced with Mobile & Web UI: ₹199 / ₹499)
  pro_standard: { amount: 19900, name: 'Standard Pro (6 Months - ₹199)' },
  pro_premium: { amount: 49900, name: 'Elite Pro (1 Year - ₹499)' },
  pro_elite: { amount: 49900, name: 'Elite Pro (1 Year - ₹499)' },

  // Backward compatibility mappings
  biz_monthly: { amount: 39900, name: 'Standard Business Listing (6 Months - ₹399)' },
  biz_half_yearly: { amount: 39900, name: 'Standard Business Listing (6 Months - ₹399)' },
  biz_yearly: { amount: 99900, name: 'Premium Featured Business (1 Year - ₹999)' },
  pro_monthly: { amount: 19900, name: 'Standard Pro (6 Months - ₹199)' },
  pro_half_yearly: { amount: 19900, name: 'Standard Pro (6 Months - ₹199)' },
  pro_yearly: { amount: 49900, name: 'Elite Pro (1 Year - ₹499)' },
  monthly: { amount: 39900, name: 'Standard Business Listing (6 Months - ₹399)' },
  half_yearly: { amount: 39900, name: 'Standard Business Listing (6 Months - ₹399)' },
  yearly: { amount: 99900, name: 'Premium Featured Business (1 Year - ₹999)' },
  standard: { amount: 39900, name: 'Standard Business Listing (6 Months - ₹399)' },
  verified: { amount: 39900, name: 'Standard Business Listing (6 Months - ₹399)' },
  premium: { amount: 99900, name: 'Premium Featured Business (1 Year - ₹999)' },
};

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
    let decoded;
    try {
      // Ensure Admin app is initialized via getAdminDb() before calling getAuth()
      getAdminDb();
      decoded = await getAuth().verifyIdToken(idToken);
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired session. Please sign in again.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { planId, businessId, professionalId, proId, businessName, phone, email } = body;
    const targetProId = String(professionalId || proId || '').trim();
    const targetBizId = String(businessId || '').trim();

    if (!planId || !PLAN_PRICES[planId]) {
      return NextResponse.json(
        { success: false, error: 'Invalid plan selected' },
        { status: 400 }
      );
    }

    const adminDb = getAdminDb();

    // Verify ownership of the target listing (if provided)
    if (targetBizId) {
      const bizSnap = await adminDb.collection('businesses').doc(targetBizId).get();
      if (bizSnap.exists) {
        const bizOwner = bizSnap.data()?.ownerUid;
        if (bizOwner && bizOwner !== decoded.uid) {
          return NextResponse.json(
            { success: false, error: 'You do not have permission to pay for this business.' },
            { status: 403 }
          );
        }
      }
    }
    if (targetProId) {
      const proSnap = await adminDb.collection('professionals').doc(targetProId).get();
      if (proSnap.exists) {
        const proData = proSnap.data();
        const proOwner = proData?.userId || proData?.ownerUid;
        if (proOwner && proOwner !== decoded.uid) {
          return NextResponse.json(
            { success: false, error: 'You do not have permission to pay for this profile.' },
            { status: 403 }
          );
        }
      }
    }

    const plan = PLAN_PRICES[planId];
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
    const safeName = String(businessName || '').trim().slice(0, 120);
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
        userId: decoded.uid,
      },
    });
    const orderId = order.id;

    // Record order initiation in Firestore via Admin SDK (authoritative server record — fail closed)
    await adminDb.collection('payments').add({
      orderId,
      userId: decoded.uid,
      businessId: targetBizId,
      professionalId: targetProId,
      businessName: safeName,
      planId,
      planName: plan.name,
      amount: plan.amount / 100,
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
