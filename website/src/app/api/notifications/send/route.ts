import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/config/firebaseAdmin';

const ADMIN_EMAILS = [
  'kurnoolone1@gmail.com',
  'pearsrobert174@gmail.com',
  'ananthashayana592@gmail.com',
  'chiyan150304@gmail.com',
  'admin@kurnoolone.com',
];

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!idToken) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const adminDb = getAdminDb();
    const adminAuth = getAdminAuth();
    let decoded;
    try {
      decoded = await adminAuth.verifyIdToken(idToken);
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid admin session' }, { status: 401 });
    }

    const callerEmail = (decoded.email || '').toLowerCase();
    let isAdminUser = ADMIN_EMAILS.includes(callerEmail);
    if (!isAdminUser) {
      const userSnap = await adminDb.collection('users').doc(decoded.uid).get();
      const role = userSnap.data()?.role;
      isAdminUser = role === 'admin' || role === 'super_admin';
    }
    if (!isAdminUser) {
      return NextResponse.json({ success: false, error: 'Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const title = String(body.title || '').trim().slice(0, 120);
    const message = String(body.body || body.message || '').trim().slice(0, 500);
    const targetScreen = String(body.targetScreen || 'Home').slice(0, 40);
    const rawImg = body.imageUrl ? String(body.imageUrl).trim() : '';
    const imageUrl = rawImg.startsWith('https://') ? rawImg.slice(0, 500) : undefined;

    if (!title || !message) {
      return NextResponse.json({ success: false, error: 'Title and message are required' }, { status: 400 });
    }

    // Gather unique valid Expo push tokens from users collection
    const usersSnap = await adminDb.collection('users').get();
    const tokensSet = new Set<string>();
    usersSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const token = data?.expoPushToken || data?.pushToken;
      if (
        typeof token === 'string' &&
        (token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['))
      ) {
        tokensSet.add(token);
      }
    });

    const tokens = Array.from(tokensSet);
    if (tokens.length === 0) {
      return NextResponse.json({
        success: true,
        totalTokens: 0,
        sentCount: 0,
        note: 'Announcement saved in-app; no mobile devices have registered push tokens yet.',
      });
    }

    // Send in batches of 100 via Expo Push API
    let sentCount = 0;
    const chunkSize = 100;
    for (let i = 0; i < tokens.length; i += chunkSize) {
      const chunk = tokens.slice(i, i + chunkSize);
      const messages = chunk.map((to) => ({
        to,
        sound: 'default',
        channelId: 'default',
        priority: 'high',
        title,
        body: message,
        data: { screen: targetScreen, imageUrl: imageUrl || '' },
      }));

      const expoRes = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messages),
      });

      if (expoRes.ok) {
        sentCount += chunk.length;
      }
    }

    return NextResponse.json({
      success: true,
      totalTokens: tokens.length,
      sentCount,
    });
  } catch (err: any) {
    console.error('Push notification send error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to send push notifications' },
      { status: 500 }
    );
  }
}
