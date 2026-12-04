import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/config/firebaseAdmin';

// Simple in-memory sliding-window rate limiter per IP (protects against code enumeration)
const ipHits = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_REQ_PER_MIN = 30;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || now > entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_REQ_PER_MIN;
}

export async function GET(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'unknown';
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { valid: false, exists: false, error: 'Too many requests. Please try again in a minute.' },
        { status: 429 }
      );
    }

    const rawCode = (req.nextUrl.searchParams.get('code') || '').trim().toUpperCase();
    if (!rawCode || rawCode.length < 3 || rawCode.length > 24 || !/^[A-Z0-9_-]+$/.test(rawCode)) {
      return NextResponse.json({ valid: false, exists: false });
    }

    const adminDb = getAdminDb();
    const snap = await adminDb
      .collection('partners')
      .where('partnerCode', '==', rawCode)
      .limit(1)
      .get();

    if (snap.empty) {
      return NextResponse.json({ valid: false, exists: false });
    }

    const data = snap.docs[0].data();
    const isActive = !data?.status || data.status === 'active';
    // Return ONLY non-PII first name / display label (never phone, email, UPI, or balances)
    const rawName = String(data?.fullName || data?.name || 'Kurnool One Partner').trim();
    const firstName = rawName.split(/\s+/)[0] || 'Kurnool One Partner';

    return NextResponse.json({
      valid: isActive,
      exists: true,
      partnerName: firstName,
    });
  } catch (err) {
    console.error('validate-code error:', err);
    return NextResponse.json({ valid: false, exists: false }, { status: 500 });
  }
}
