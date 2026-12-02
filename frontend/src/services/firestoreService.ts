import {
  collection, doc, getDoc, getDocs, addDoc, setDoc,
  updateDoc, deleteDoc, query, where, orderBy, limit,
  serverTimestamp, writeBatch, increment, getCountFromServer,
  collectionGroup,
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { deleteUser, signInAnonymously } from 'firebase/auth';
import { db, storage, auth } from '../config/firebase';

// ─── HELPERS ────────────────────────────────────────────────────────────────

export const mapPost = (id: string, data: any): any => ({
  id,
  title_en:      data.title_en || data.caption || '',
  title_te:      data.title_te || data.caption || '',
  content_en:    data.content_en || '',
  content_te:    data.content_te || '',
  author_name:   data.userName || 'Anonymous',
  author_photo:  data.userPhotoURL || null,
  author_id:     data.userId || '',
  media_url:     data.mediaUrl || null,
  type:          data.type || data.mediaType || 'text',
  like_count:    data.likeCount || 0,
  comment_count: data.commentCount || 0,
  liked_by_me:   false,
  name_en:       data.categoryName_en || 'General',
  name_te:       data.categoryName_te || 'సాధారణం',
  is_promotion:  data.isPromotion || false,
  is_quick_clip: data.isQuickClip || false,
  status:        data.status || 'approved',
  privacy:       data.privacy || 'public',
  created_at:    data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
});

// ─── USER ────────────────────────────────────────────────────────────────────

export const createOrUpdateUser = async (firebaseUser: any, extraName?: string) => {
  const userRef = doc(db, 'users', firebaseUser.uid);
  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    await setDoc(userRef, {
      name:          firebaseUser.displayName || '',
      email:         firebaseUser.email || '',
      photoURL:      firebaseUser.photoURL || '',
      role:          'user',
      followerCount: 0,
      followingCount:0,
      location:      extraName || '',
      bio:           '',
      createdAt:     serverTimestamp(),
    });
  } else {
    await updateDoc(userRef, {
      name:     snap.data().name || firebaseUser.displayName,
      photoURL: snap.data().photoURL || firebaseUser.photoURL,
    });
  }

  const updated = await getDoc(userRef);
  return { id: updated.id, ...updated.data() };
};

export const getUser = async (uid: string) => {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
};

export const updateUserProfile = async (uid: string, data: any) => {
  await updateDoc(doc(db, 'users', uid), data);
};

export const deleteUserAccount = async (uid: string, userPhone?: string) => {
  try {
    // 1. Fetch user's registered phone if not passed
    let phoneToRelease = userPhone || auth.currentUser?.phoneNumber || '';
    try {
      const userDocSnap = await getDoc(doc(db, 'users', uid));
      if (userDocSnap.exists()) {
        const uData = userDocSnap.data();
        if (uData.phone && !phoneToRelease) phoneToRelease = uData.phone;
      }
    } catch (e) {
      console.warn('Could not read user profile for deletion:', e);
    }

    const batch = writeBatch(db);
    const businessIdsToDelete: string[] = [];

    // 2. Find and delete all Commercial Businesses owned by this user
    try {
      const bizQ = query(collection(db, 'businesses'), where('ownerUid', '==', uid));
      const bizSnap = await getDocs(bizQ);
      bizSnap.forEach(d => {
        businessIdsToDelete.push(d.id);
        batch.delete(d.ref);
      });

      if (auth.currentUser?.email) {
        const bizEmailQ = query(collection(db, 'businesses'), where('ownerEmail', '==', auth.currentUser.email));
        const bizEmailSnap = await getDocs(bizEmailQ);
        bizEmailSnap.forEach(d => {
          if (!businessIdsToDelete.includes(d.id)) {
            businessIdsToDelete.push(d.id);
            batch.delete(d.ref);
          }
        });
      }
    } catch (e) {
      console.warn('Error queuing businesses for deletion:', e);
    }

    // 3. Delete all promotions/offers associated with user's businesses
    for (const bId of businessIdsToDelete) {
      try {
        const promoQ = query(collection(db, 'promotions'), where('businessId', '==', bId));
        const promoSnap = await getDocs(promoQ);
        promoSnap.forEach(p => batch.delete(p.ref));
      } catch (e) {
        console.warn('Error deleting business promos:', e);
      }
    }

    // 4. Find and delete all Professional profiles owned by this user
    try {
      const proQ = query(collection(db, 'professionals'), where('userId', '==', uid));
      const proSnap = await getDocs(proQ);
      proSnap.forEach(d => batch.delete(d.ref));
    } catch (e) {
      console.warn('Error queuing professionals for deletion:', e);
    }

    // 5. Delete community posts
    try {
      const postsQ = query(collection(db, 'posts'), where('userId', '==', uid));
      const postSnap = await getDocs(postsQ);
      postSnap.forEach(p => batch.delete(p.ref));
    } catch (e) {
      console.warn('Error queuing posts for deletion:', e);
    }

    // 6. Delete house rentals
    try {
      const rentQ = query(collection(db, 'house_rentals'), where('ownerUid', '==', uid));
      const rentSnap = await getDocs(rentQ);
      rentSnap.forEach(r => batch.delete(r.ref));
    } catch (e) {
      console.warn('Error queuing rentals for deletion:', e);
    }

    // 7. Delete classifieds / marketplace items
    try {
      const marketQ = query(collection(db, 'marketplace'), where('sellerUid', '==', uid));
      const marketSnap = await getDocs(marketQ);
      marketSnap.forEach(m => batch.delete(m.ref));

      const marketItemsQ = query(collection(db, 'marketplace_items'), where('sellerUid', '==', uid));
      const marketItemsSnap = await getDocs(marketItemsQ);
      marketItemsSnap.forEach(m => batch.delete(m.ref));
    } catch (e) {
      console.warn('Error queuing marketplace items for deletion:', e);
    }

    // 8. Delete blood donor listings if registered with this phone
    if (phoneToRelease) {
      try {
        const cleanPhone = phoneToRelease.replace(/\D/g, '').slice(-10);
        const donorQ = query(collection(db, 'blood_donors'));
        const donorSnap = await getDocs(donorQ);
        donorSnap.forEach(d => {
          const dPhone = (d.data().phone || '').replace(/\D/g, '').slice(-10);
          if (dPhone && dPhone === cleanPhone) {
            batch.delete(d.ref);
          }
        });
      } catch (e) {
        console.warn('Error queuing blood donor for deletion:', e);
      }

      // 9. Release registered phone role from 'registered_phones'
      try {
        const formatted = sanitizePhone(phoneToRelease);
        batch.delete(doc(db, 'registered_phones', formatted));
      } catch (e) {
        console.warn('Error releasing registered phone:', e);
      }
    }

    // 10. Delete linked Partner Program account (preserve partner_ledger for tax/accounting audit)
    try {
      batch.delete(doc(db, 'partners', uid));
    } catch (e) {
      console.warn('Error queuing partner account for deletion:', e);
    }

    // 11. Delete user profile doc
    batch.delete(doc(db, 'users', uid));

    // Commit all deletions in Firestore atomically
    await batch.commit();

    // 11. Delete Firebase Auth user
    if (auth.currentUser) {
      try {
        await deleteUser(auth.currentUser);
      } catch (authErr) {
        console.warn('Auth user deletion requires recent sign-in:', authErr);
      }
    }
  } catch (err) {
    console.error('deleteUserAccount critical error:', err);
    throw err;
  }
};

export const uploadProfilePhoto = async (uid: string, uri: string): Promise<string> => {
  const storageRef = ref(storage, `avatars/${uid}/profile.jpg`);
  const response = await fetch(uri);
  const blob = await response.blob();
  const task = await uploadBytesResumable(storageRef, blob);
  const url = await getDownloadURL(task.ref);
  await updateDoc(doc(db, 'users', uid), { photoURL: url });
  return url;
};

// ─── PHONE AUTH & ROLE EXCLUSIVITY ──────────────────────────────────────────

export const sanitizePhone = (rawPhone: string): string => {
  const cleaned = rawPhone.trim().replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+91')) return cleaned;
  if (cleaned.startsWith('91') && cleaned.length === 12) return `+${cleaned}`;
  const digitsOnly = cleaned.replace(/\D/g, '');
  if (digitsOnly.length === 10) return `+91${digitsOnly}`;
  return cleaned;
};

export interface PhoneExclusivityResult {
  allowed: boolean;
  existingRole?: 'business' | 'professional';
  message?: string;
  phoneDoc?: any;
}

export const checkPhoneRoleExclusivity = async (
  phone: string,
  requestedRole: 'business' | 'professional'
): Promise<PhoneExclusivityResult> => {
  const formattedPhone = sanitizePhone(phone);
  if (!formattedPhone || formattedPhone.replace(/\D/g, '').length < 10) {
    return { allowed: false, message: 'Please enter a valid 10-digit mobile number.' };
  }

  try {
    const phoneRef = doc(db, 'registered_phones', formattedPhone);
    const snap = await getDoc(phoneRef);

    if (snap.exists()) {
      const data = snap.data();
      // Allow dual-role registration: a citizen/merchant can own both a business listing and a professional profile
      const roles = Array.isArray(data.roles) ? data.roles : [data.role].filter(Boolean);
      return { allowed: true, phoneDoc: data, existingRole: data.role };
    }
    return { allowed: true };
  } catch (error) {
    console.warn('Phone role check error/offline fallback:', error);
    return { allowed: true };
  }
};

export const registerPhoneRole = async (
  phone: string,
  role: 'business' | 'professional',
  uid: string,
  extra?: { name?: string; businessName?: string }
): Promise<void> => {
  const formattedPhone = sanitizePhone(phone);
  try {
    const phoneRef = doc(db, 'registered_phones', formattedPhone);
    const phoneSnap = await getDoc(phoneRef);
    let existingRoles: string[] = [];
    if (phoneSnap.exists()) {
      const pData = phoneSnap.data();
      existingRoles = Array.isArray(pData.roles) ? pData.roles : [pData.role].filter(Boolean);
    }
    if (!existingRoles.includes(role)) {
      existingRoles.push(role);
    }

    await setDoc(phoneRef, {
      phone: formattedPhone,
      role,
      roles: existingRoles,
      uid,
      name: extra?.name || '',
      businessName: extra?.businessName || '',
      hasBusiness: existingRoles.includes('business'),
      hasProfessional: existingRoles.includes('professional'),
      updatedAt: serverTimestamp(),
    }, { merge: true });

    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    let userRoles: string[] = [];
    if (userSnap.exists()) {
      const uData = userSnap.data();
      userRoles = Array.isArray(uData.roles) ? uData.roles : [uData.role].filter(Boolean);
    }
    if (!userRoles.includes(role)) {
      userRoles.push(role);
    }

    await setDoc(userRef, {
      phone: formattedPhone,
      role,
      roles: userRoles,
      hasBusiness: userRoles.includes('business'),
      hasProfessional: userRoles.includes('professional'),
      updatedAt: serverTimestamp(),
    }, { merge: true });
  } catch (err) {
    console.warn('registerPhoneRole non-fatal warning:', err);
  }
};

// ─── CATEGORIES ─────────────────────────────────────────────────────────────

const DEFAULT_CATEGORIES = [
  { name_en: 'Politics',  name_te: 'రాజకీయాలు' },
  { name_en: 'Crime',     name_te: 'నేరాలు' },
  { name_en: 'Jobs',      name_te: 'ఉద్యోగాలు' },
  { name_en: 'Education', name_te: 'విద్య' },
  { name_en: 'Weather',   name_te: 'వాతావరణం' },
  { name_en: 'Local',     name_te: 'స్థానికం' },
];

export const getCategories = async () => {
  const snap = await getDocs(collection(db, 'categories'));
  if (snap.empty) {
    const batch = writeBatch(db);
    DEFAULT_CATEGORIES.forEach(cat => {
      batch.set(doc(collection(db, 'categories')), cat);
    });
    await batch.commit();
    return DEFAULT_CATEGORIES;
  }
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

// ─── POSTS ───────────────────────────────────────────────────────────────────

export const fetchFeedPosts = async (currentUid?: string): Promise<any[]> => {
  const q = query(
    collection(db, 'posts'),
    where('status', '==', 'approved'),
    where('isPromotion', '==', false),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  const snap = await getDocs(q);
  const posts = snap.docs.map(d => mapPost(d.id, d.data()));

  const filteredPosts = [];
  for (const post of posts) {
    if (post.is_quick_clip) continue;

    if (!post.privacy || post.privacy === 'public') {
      filteredPosts.push(post);
    } else if (currentUid) {
      if (post.author_id === currentUid) {
        filteredPosts.push(post);
      } else if (post.privacy === 'followers') {
        const following = await checkIsFollowing(currentUid, post.author_id);
        if (following) filteredPosts.push(post);
      }
    }
  }
  return filteredPosts;
};

export const fetchPromotions = async (): Promise<any[]> => {
  const q = query(
    collection(db, 'posts'),
    where('isPromotion', '==', true),
    where('status', '==', 'approved'),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => mapPost(d.id, d.data()));
};

export const fetchQuickClips = async (): Promise<any[]> => {
  const q = query(
    collection(db, 'posts'),
    where('isQuickClip', '==', true),
    where('status', '==', 'approved'),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => mapPost(d.id, d.data()));
};

export const fetchUserPosts = async (uid: string): Promise<any[]> => {
  const q = query(
    collection(db, 'posts'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => mapPost(d.id, d.data()));
};

export const fetchPendingPromotions = async (): Promise<any[]> => {
  const q = query(
    collection(db, 'posts'),
    where('isPromotion', '==', true),
    where('status', '==', 'pending'),
    orderBy('createdAt', 'asc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => mapPost(d.id, d.data()));
};

export const createPost = async (
  data: any,
  mediaFile?: { uri: string; type: 'image' | 'video' },
): Promise<any> => {
  const user = auth.currentUser;
  if (!user) throw new Error('Not authenticated');

  const userSnap = await getDoc(doc(db, 'users', user.uid));
  const userData = userSnap.data();

  let mediaUrl: string | null = null;
  if (mediaFile) {
    const filename = mediaFile.uri.split('/').pop() || `upload_${Date.now()}`;
    const storageRef = ref(storage, `posts/${user.uid}/${Date.now()}_${filename}`);
    const response = await fetch(mediaFile.uri);
    const blob = await response.blob();
    const uploadTask = await uploadBytesResumable(storageRef, blob);
    mediaUrl = await getDownloadURL(uploadTask.ref);
  }

  const postData = {
    userId:       user.uid,
    userName:     userData?.name || user.displayName || 'Anonymous',
    userPhotoURL: userData?.photoURL || user.photoURL || '',
    title_en:     data.title_en || data.caption || '',
    title_te:     data.title_te || data.caption || '',
    content_en:   data.content_en || '',
    content_te:   data.content_te || '',
    caption:      data.caption || data.title_en || '',
    mediaUrl,
    type:         mediaFile?.type || 'text',
    categoryId:   data.categoryId || null,
    location:     data.location || '',
    isPromotion:  data.isPromotion || false,
    isQuickClip:  data.isQuickClip || false,
    status:       (data.isPromotion && userData?.role !== 'admin') ? 'pending' : 'approved',
    privacy:      data.privacy || 'public',
    likeCount:    0,
    commentCount: 0,
    reportCount:  0,
    createdAt:    serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, 'posts'), postData);
  return { id: docRef.id, ...postData };
};

export const deletePost = async (postId: string) => {
  await deleteDoc(doc(db, 'posts', postId));
};

export const updatePostStatus = async (postId: string, status: 'approved' | 'rejected') => {
  await updateDoc(doc(db, 'posts', postId), { status });
};

// ─── LIKES ───────────────────────────────────────────────────────────────────

export const toggleLike = async (postId: string, uid: string) => {
  const likeRef  = doc(db, 'posts', postId, 'likes', uid);
  const postRef  = doc(db, 'posts', postId);
  const likeSnap = await getDoc(likeRef);

  if (likeSnap.exists()) {
    await deleteDoc(likeRef);
    await updateDoc(postRef, { likeCount: increment(-1) });
    const postSnap = await getDoc(postRef);
    return { liked: false, like_count: (postSnap.data()?.likeCount || 0) };
  } else {
    await setDoc(likeRef, { userId: uid, createdAt: serverTimestamp() });
    await updateDoc(postRef, { likeCount: increment(1) });

    // Notify post author
    const postSnap = await getDoc(postRef);
    const postData = postSnap.data();
    if (postData && postData.userId !== uid) {
      await addNotification(postData.userId, {
        type: 'like', actorId: uid,
        postId, postTitle: postData.title_en || postData.caption || '',
      });
    }
    return { liked: true, like_count: (postSnap.data()?.likeCount || 0) };
  }
};

// ─── COMMENTS ────────────────────────────────────────────────────────────────

export const getComments = async (postId: string) => {
  const q = query(
    collection(db, 'posts', postId, 'comments'),
    orderBy('createdAt', 'asc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({
    id: d.id,
    ...d.data(),
    created_at: d.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
  }));
};

export const addComment = async (postId: string, uid: string, content: string) => {
  const user = auth.currentUser;
  const userSnap = await getDoc(doc(db, 'users', uid));
  const userData = userSnap.data();

  const commentRef = await addDoc(collection(db, 'posts', postId, 'comments'), {
    userId:       uid,
    userName:     userData?.name || user?.displayName || 'Anonymous',
    userPhotoURL: userData?.photoURL || user?.photoURL || '',
    content:      content.trim(),
    createdAt:    serverTimestamp(),
  });

  await updateDoc(doc(db, 'posts', postId), { commentCount: increment(1) });

  const postSnap = await getDoc(doc(db, 'posts', postId));
  const postData = postSnap.data();
  if (postData && postData.userId !== uid) {
    await addNotification(postData.userId, {
      type: 'comment', actorId: uid,
      postId, postTitle: postData.title_en || postData.caption || '',
    });
  }
  return { id: commentRef.id };
};

// ─── REPORTS ─────────────────────────────────────────────────────────────────

export const reportPost = async (postId: string, uid: string, reason?: string) => {
  await setDoc(doc(db, 'posts', postId, 'reports', uid), {
    userId: uid, reason: reason || '', createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, 'posts', postId), { reportCount: increment(1) });
};

export const fetchReportedPosts = async () => {
  const q = query(collection(db, 'posts'), where('reportCount', '>', 0));
  const snap = await getDocs(q);
  return snap.docs.map(d => mapPost(d.id, d.data()));
};

export const dismissPostReports = async (postId: string) => {
  await updateDoc(doc(db, 'posts', postId), { reportCount: 0 });
};

// ─── FOLLOWERS / FOLLOWING ──────────────────────────────────────────────────

export const toggleFollowUser = async (currentUid: string, targetUid: string) => {
  const followRef = doc(db, 'users', targetUid, 'followers', currentUid);
  const followingRef = doc(db, 'users', currentUid, 'following', targetUid);

  const snap = await getDoc(followRef);
  if (snap.exists()) {
    await deleteDoc(followRef);
    await deleteDoc(followingRef);
    await updateDoc(doc(db, 'users', targetUid), { followerCount: increment(-1) });
    await updateDoc(doc(db, 'users', currentUid), { followingCount: increment(-1) });
    return false;
  } else {
    await setDoc(followRef, { createdAt: serverTimestamp() });
    await setDoc(followingRef, { createdAt: serverTimestamp() });
    await updateDoc(doc(db, 'users', targetUid), { followerCount: increment(1) });
    await updateDoc(doc(db, 'users', currentUid), { followingCount: increment(1) });
    return true;
  }
};

export const checkIsFollowing = async (currentUid: string, targetUid: string) => {
  const snap = await getDoc(doc(db, 'users', targetUid, 'followers', currentUid));
  return snap.exists();
};

// ─── SAVED POSTS ────────────────────────────────────────────────────────────

export const toggleSavePost = async (uid: string, postId: string) => {
  const savedRef = doc(db, 'users', uid, 'savedPosts', postId);
  const snap = await getDoc(savedRef);
  if (snap.exists()) {
    await deleteDoc(savedRef);
    return false;
  } else {
    await setDoc(savedRef, { createdAt: serverTimestamp() });
    return true;
  }
};

export const checkIsSaved = async (uid: string, postId: string) => {
  const snap = await getDoc(doc(db, 'users', uid, 'savedPosts', postId));
  return snap.exists();
};

export const fetchSavedPosts = async (uid: string) => {
  const q = query(collection(db, 'users', uid, 'savedPosts'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  const postPromises = snap.docs.map(async (d) => {
    const postSnap = await getDoc(doc(db, 'posts', d.id));
    if (postSnap.exists()) return mapPost(postSnap.id, postSnap.data());
    return null;
  });
  const posts = await Promise.all(postPromises);
  return posts.filter(Boolean);
};

export const fetchSavedPostIds = async (uid: string): Promise<string[]> => {
  const snap = await getDocs(collection(db, 'users', uid, 'savedPosts'));
  return snap.docs.map(d => d.id);
};


// ─── NOTIFICATIONS ───────────────────────────────────────────────────────────

export const addNotification = async (targetUid: string, data: any) => {
  const actorSnap = await getDoc(doc(db, 'users', data.actorId));
  const actorData = actorSnap.data();
  await addDoc(collection(db, 'users', targetUid, 'notifications'), {
    type:       data.type,
    actorId:    data.actorId,
    actorName:  actorData?.name || 'Someone',
    actorPhoto: actorData?.photoURL || '',
    postId:     data.postId || null,
    postTitle:  data.postTitle || '',
    isRead:     false,
    createdAt:  serverTimestamp(),
  });
};

export const getNotifications = async (uid: string) => {
  const q = query(
    collection(db, 'users', uid, 'notifications'),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({
    id: d.id, ...d.data(),
    created_at: d.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
  }));
};

export const markNotificationsRead = async (uid: string) => {
  const q = query(
    collection(db, 'users', uid, 'notifications'),
    where('isRead', '==', false),
  );
  const snap = await getDocs(q);
  const batch = writeBatch(db);
  snap.forEach(d => batch.update(d.ref, { isRead: true }));
  await batch.commit();
};

export const getBroadcastNotifications = async (limitCount = 30) => {
  try {
    const q = query(
      collection(db, 'broadcast_notifications'),
      orderBy('createdAt', 'desc'),
      limit(limitCount),
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({
      id: d.id,
      ...d.data(),
      isBroadcast: true,
      created_at: (d.data() as any).createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
    }));
  } catch (err) {
    console.warn('getBroadcastNotifications error:', err);
    return [];
  }
};

export const sendBroadcastNotification = async (notif: {
  title: string;
  body: string;
  category?: string;
  targetAudience?: string;
  actionUrl?: string;
  imageUrl?: string;
}) => {
  const colRef = collection(db, 'broadcast_notifications');
  const docRef = await addDoc(colRef, {
    ...notif,
    category: notif.category || 'general',
    targetAudience: notif.targetAudience || 'all',
    status: 'sent',
    senderName: 'Kurnool One Admin',
    createdAt: serverTimestamp(),
  });
  return docRef.id;
};


// ─── ADMIN ───────────────────────────────────────────────────────────────────

export const getAdminStats = async () => {
  const [usersCount, postsCount, pendingSnap] = await Promise.all([
    getCountFromServer(collection(db, 'users')),
    getCountFromServer(query(collection(db, 'posts'), where('status', '==', 'approved'))),
    getCountFromServer(query(
      collection(db, 'posts'),
      where('isPromotion', '==', true),
      where('status', '==', 'pending'),
    )),
  ]);
  const reportsSnap = await getCountFromServer(collectionGroup(db, 'reports'));
  return {
    total_users:         usersCount.data().count,
    total_posts:         postsCount.data().count,
    pending_promotions:  pendingSnap.data().count,
    total_reports:       reportsSnap.data().count,
  };
};

export const fetchAllUsers = async () => {
  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

export const banUser = async (uid: string, banned: boolean) => {
  await updateDoc(doc(db, 'users', uid), {
    isBanned: banned,
  });
};

export const changeUserRole = async (
  uid: string,
  role: 'user' | 'business' | 'professional' | 'admin' | 'super_admin'
) => {
  await updateDoc(doc(db, 'users', uid), { role });
};

export const grantRoleWithAudit = async (
  targetUserId: string,
  newRole: 'user' | 'business' | 'professional' | 'admin' | 'super_admin',
  grantedByUid: string,
  grantedByEmail?: string,
  notes?: string
) => {
  await updateDoc(doc(db, 'users', targetUserId), {
    role: newRole,
    roleUpdatedAt: serverTimestamp(),
  });

  await addDoc(collection(db, 'admin_access_grants'), {
    targetUserId,
    role: newRole,
    grantedByUid,
    grantedByEmail: grantedByEmail || '',
    notes: notes || 'Admin manual access grant',
    createdAt: serverTimestamp(),
  });
};

// ─── ANONYMOUS (Skip Login) ──────────────────────────────────────────────────

export const signInAnon = async () => {
  const result = await signInAnonymously(auth);
  return result.user;
};

// ─── PROMOTION BANNERS (Admin Controlled) ────────────────────────────────────

export const fetchPromotionBanners = async () => {
  const q = query(collection(db, 'promotionBanners'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

export const createPromotionBanner = async (data: {
  imageUrl: string;
  redirectUrl?: string;
  title?: string;
  active: boolean;
}) => {
  return addDoc(collection(db, 'promotionBanners'), {
    ...data,
    createdAt: serverTimestamp(),
  });
};

export const updatePromotionBanner = async (id: string, data: Partial<{
  imageUrl: string;
  redirectUrl: string;
  title: string;
  active: boolean;
}>) => {
  await updateDoc(doc(db, 'promotionBanners', id), data);
};

export const deletePromotionBanner = async (id: string) => {
  await deleteDoc(doc(db, 'promotionBanners', id));
};

export const uploadBannerImage = async (uid: string, uri: string): Promise<string> => {
  const response = await fetch(uri);
  const blob = await response.blob();
  const storageRef = ref(storage, `banners/${uid}_${Date.now()}.jpg`);
  await new Promise<void>((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, blob);
    uploadTask.on('state_changed', null, reject, () => resolve());
  });
  return getDownloadURL(storageRef);
};
