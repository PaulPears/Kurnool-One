import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb, FieldValue } from '@/config/firebaseAdmin';

const ADMIN_EMAILS = [
  'kurnoolone1@gmail.com',
  'pearsrobert174@gmail.com',
  'ananthashayana592@gmail.com',
  'chiyan150304@gmail.com',
  'admin@kurnoolone.com',
];

async function deleteDocsInChunks(
  adminDb: FirebaseFirestore.Firestore,
  refs: FirebaseFirestore.DocumentReference[]
): Promise<number> {
  const CHUNK = 400;
  let deleted = 0;
  for (let i = 0; i < refs.length; i += CHUNK) {
    const batch = adminDb.batch();
    const slice = refs.slice(i, i + CHUNK);
    slice.forEach((ref) => batch.delete(ref));
    await batch.commit();
    deleted += slice.length;
  }
  return deleted;
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!idToken) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const adminDb = getAdminDb();
    const adminAuth = getAdminAuth();
    let decoded;
    try {
      decoded = await adminAuth.verifyIdToken(idToken);
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid or expired session' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const requestedUid = typeof body.targetUid === 'string' ? body.targetUid.trim() : '';
    const requestId = typeof body.requestId === 'string' ? body.requestId.trim() : '';
    const identifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';

    const callerEmail = (decoded.email || '').toLowerCase();
    let isCallerAdmin = ADMIN_EMAILS.includes(callerEmail);
    if (!isCallerAdmin) {
      const callerSnap = await adminDb.collection('users').doc(decoded.uid).get();
      const role = callerSnap.data()?.role;
      isCallerAdmin = role === 'admin' || role === 'super_admin';
    }

    let targetUid = decoded.uid;

    // Admin fulfilling a deletion request by UID or email/phone identifier
    if ((requestedUid && requestedUid !== decoded.uid) || (requestId && isCallerAdmin)) {
      if (!isCallerAdmin) {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      }
      if (requestedUid) {
        targetUid = requestedUid;
      } else if (identifier) {
        try {
          if (identifier.includes('@')) {
            const authUser = await adminAuth.getUserByEmail(identifier.toLowerCase());
            targetUid = authUser.uid;
          } else {
            const digits = identifier.replace(/\D/g, '').slice(-10);
            if (digits.length === 10) {
              const variants = [digits, `+91${digits}`, `91${digits}`];
              const [phoneSnap, phoneNumberSnap] = await Promise.all([
                adminDb.collection('users').where('phone', 'in', variants).limit(1).get(),
                adminDb.collection('users').where('phoneNumber', 'in', variants).limit(1).get(),
              ]);
              targetUid = !phoneSnap.empty
                ? phoneSnap.docs[0].id
                : !phoneNumberSnap.empty
                  ? phoneNumberSnap.docs[0].id
                  : '';
            } else {
              targetUid = '';
            }
          }
        } catch {
          targetUid = '';
        }
      } else {
        targetUid = '';
      }
    }

    const refsToDelete: FirebaseFirestore.DocumentReference[] = [];

    if (targetUid) {
      // Prevent accidental self-deletion of protected admin accounts
      if (isCallerAdmin && targetUid === decoded.uid) {
        return NextResponse.json(
          { success: false, error: 'Protected admin accounts cannot be self-deleted.' },
          { status: 403 }
        );
      }

      const targetUserSnap = await adminDb.collection('users').doc(targetUid).get();
      if (targetUserSnap.exists) {
        refsToDelete.push(targetUserSnap.ref);
      }

      // Subcollections under users/{uid}
      for (const sub of ['notifications', 'savedPosts']) {
        const subSnap = await adminDb.collection('users').doc(targetUid).collection(sub).get();
        subSnap.docs.forEach((d) => refsToDelete.push(d.ref));
      }

      // Partner profile (financial ledger `partner_ledger`, `payments`, and `subscriptions` are retained for statutory tax compliance)
      const partnerRef = adminDb.collection('partners').doc(targetUid);
      const partnerSnap = await partnerRef.get();
      if (partnerSnap.exists) {
        const auditSub = await partnerRef.collection('audit_history').get();
        auditSub.docs.forEach((d) => refsToDelete.push(d.ref));
        refsToDelete.push(partnerRef);
      }

      // Owned collections across the platform
      const ownerQueries: Array<[string, string]> = [
        ['businesses', 'ownerUid'],
        ['businesses', 'userId'],
        ['professionals', 'userId'],
        ['professionals', 'ownerUid'],
        ['marketplace', 'sellerUid'],
        ['house_rentals', 'ownerUid'],
        ['promotions', 'ownerUid'],
        ['posts', 'userId'],
        ['registered_phones', 'uid'],
        ['leads', 'targetOwnerUid'],
        ['leads', 'citizenUid'],
      ];

      const seenPaths = new Set<string>(refsToDelete.map((r) => r.path));
      for (const [col, field] of ownerQueries) {
        const qSnap = await adminDb.collection(col).where(field, '==', targetUid).get();
        for (const docSnap of qSnap.docs) {
          if (!seenPaths.has(docSnap.ref.path)) {
            seenPaths.add(docSnap.ref.path);
            refsToDelete.push(docSnap.ref);
          }
          // Clean up reviews subcollection for businesses / professionals
          if (col === 'businesses' || col === 'professionals') {
            const revSnap = await docSnap.ref.collection('reviews').get();
            revSnap.docs.forEach((r) => {
              if (!seenPaths.has(r.ref.path)) {
                seenPaths.add(r.ref.path);
                refsToDelete.push(r.ref);
              }
            });
          }
        }
      }

      await deleteDocsInChunks(adminDb, refsToDelete);

      // Delete Firebase Auth account reliably (no requires-recent-login failure)
      try {
        await adminAuth.deleteUser(targetUid);
      } catch (authErr: any) {
        if (authErr?.code !== 'auth/user-not-found') {
          console.error('Admin Auth deleteUser failed:', authErr?.code || authErr?.message);
          return NextResponse.json(
            { success: false, error: 'User data was cleared, but Auth account deletion failed. Please retry.' },
            { status: 500 }
          );
        }
      }
    }

    // Mark deletion request completed (or not_found) if triggered from Admin Console
    if (requestId && isCallerAdmin) {
      await adminDb.collection('deletion_requests').doc(requestId).update({
        status: targetUid ? 'completed' : 'not_found',
        deletedUid: targetUid || 'not_found',
        deletedDocsCount: refsToDelete.length,
        processedBy: decoded.email || decoded.uid,
        processedAt: FieldValue.serverTimestamp(),
      });
    }

    return NextResponse.json({
      success: true,
      deletedUid: targetUid || null,
      deletedDocsCount: refsToDelete.length,
    });
  } catch (err) {
    console.error('Account deletion error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to process account deletion. Please try again.' },
      { status: 500 }
    );
  }
}
