'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, collection, query, where, getDocs, limit } from 'firebase/firestore';
import { auth, googleProvider, db } from '@/config/firebase';

export interface UserProfileData {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  role: 'user' | 'merchant' | 'professional' | 'admin';
  hasBusiness?: boolean;
  hasProfessional?: boolean;
  hasBloodDonor?: boolean;
  myBusinessId?: string | null;
  myProfessionalId?: string | null;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfileData | null;
  loading: boolean;
  hasBusiness: boolean;
  hasProfessional: boolean;
  hasBloodDonor: boolean;
  isAdmin: boolean;
  myBusinessId: string | null;
  myProfessionalId: string | null;
  loginWithGoogle: () => Promise<User>;
  loginWithEmail: (email: string, pass: string) => Promise<User>;
  signupWithEmail: (email: string, pass: string, name: string) => Promise<User>;
  loginAsGuest: (role?: 'merchant' | 'professional' | 'user') => Promise<User>;
  loginWithPhone: (phone: string, role: 'merchant' | 'professional' | 'user', name?: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUserRoles: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);



// Helper to create a compliant mock User object
function createMockUser(cred: { uid: string; email: string; displayName: string; role?: string; password?: string }): User {
  return {
    uid: cred.uid,
    email: cred.email,
    displayName: cred.displayName,
    photoURL: null,
    emailVerified: true,
    isAnonymous: false,
    phoneNumber: null,
    providerId: 'password',
    tenantId: null,
    providerData: [],
    metadata: {
      creationTime: new Date().toISOString(),
      lastSignInTime: new Date().toISOString(),
    },
    refreshToken: 'mock-refresh-token',
    delete: async () => { },
    getIdToken: async () => 'mock-id-token',
    getIdTokenResult: async () => ({} as any),
    reload: async () => { },
    toJSON: () => ({}),
  } as unknown as User;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  // Auto-detected role states
  const [hasBusiness, setHasBusiness] = useState(false);
  const [hasProfessional, setHasProfessional] = useState(false);
  const [hasBloodDonor, setHasBloodDonor] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [myBusinessId, setMyBusinessId] = useState<string | null>(null);
  const [myProfessionalId, setMyProfessionalId] = useState<string | null>(null);

  // Check user's businesses, professional profile, and blood donor status
  const detectUserRoles = async (uid: string, userEmail?: string | null, userPhone?: string | null) => {
    try {
      const [bizSnap, proSnap, donorSnap] = await Promise.all([
        getDocs(query(collection(db, 'businesses'), where('ownerUid', '==', uid), limit(1))).catch(() => null),
        getDocs(query(collection(db, 'professionals'), where('userId', '==', uid), limit(1))).catch(() => null),
        getDocs(query(collection(db, 'blood_donors'), where('userId', '==', uid), limit(1))).catch(() => null),
      ]);

      const foundBiz = bizSnap && !bizSnap.empty ? bizSnap.docs[0] : null;
      const foundPro = proSnap && !proSnap.empty ? proSnap.docs[0] : null;
      const foundDonor = donorSnap && !donorSnap.empty ? donorSnap.docs[0] : null;

      setHasBusiness(!!foundBiz);
      setMyBusinessId(foundBiz ? foundBiz.id : null);

      setHasProfessional(!!foundPro);
      setMyProfessionalId(foundPro ? foundPro.id : null);

      setHasBloodDonor(!!foundDonor);

      // Check Admin (strict allowlist — no localStorage bypass)
      const adminEmails = [
        'pearsrobert174@gmail.com',
        'kurnoolone1@gmail.com',
        'ananthashayana592@gmail.com',
        'chiyan150304@gmail.com',
        'admin@kurnoolone.com',
      ];
      const isUserAdmin = Boolean(
        userEmail && adminEmails.includes(userEmail.toLowerCase())
      );
      setIsAdmin(isUserAdmin);
    } catch (err) {
      console.warn('Role auto-detection fallback:', err);
    }
  };

  const refreshUserRoles = async () => {
    if (user?.uid) {
      await detectUserRoles(user.uid, user.email, user.phoneNumber);
    }
  };

  // Sync user profile to Firestore (with silent offline fallback)
  const syncUserProfile = async (firebaseUser: User, roleFallback: 'user' | 'merchant' | 'professional' = 'user') => {
    try {
      const userRef = doc(db, 'users', firebaseUser.uid);
      const snap = await getDoc(userRef);

      if (!snap.exists()) {
        const newProfile: UserProfileData = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || 'Kurnool User',
          photoURL: firebaseUser.photoURL || null,
          role: roleFallback,
        };
        await setDoc(userRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
        });
        setProfile(newProfile);
      } else {
        const data = snap.data();
        const existingProfile: UserProfileData = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: data.displayName || firebaseUser.displayName || 'Kurnool User',
          photoURL: data.photoURL || firebaseUser.photoURL || null,
          role: data.role || roleFallback,
        };
        setProfile(existingProfile);
        if (data.role === 'admin') setIsAdmin(true);
      }
    } catch {
      // Offline fallback
      setProfile({
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName || 'Kurnool User',
        photoURL: firebaseUser.photoURL || null,
        role: roleFallback,
      });
    }

    await detectUserRoles(firebaseUser.uid, firebaseUser.email, firebaseUser.phoneNumber);
  };

  useEffect(() => {
    // 1. Check for stored mock user session first (for guaranteed instant demo/guest access)
    try {
      const stored = localStorage.getItem('kurnool_mock_user');
      if (stored) {
        const parsed = JSON.parse(stored);
        const mockU = createMockUser(parsed);
        setUser(mockU);
        setProfile({
          uid: parsed.uid,
          email: parsed.email,
          displayName: parsed.displayName,
          photoURL: null,
          role: parsed.role,
        });
        setLoading(false);
        return;
      }
    } catch {
      // LocalStorage not available or parse error
    }

    // 2. Listen to Firebase auth changes
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await syncUserProfile(currentUser);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      const res = await signInWithPopup(auth, googleProvider);
      await syncUserProfile(res.user);
      return res.user;
    } finally {
      setLoading(false);
    }
  };

  const loginWithEmail = async (email: string, pass: string) => {
    setLoading(true);
    try {
      const res = await signInWithEmailAndPassword(auth, email.trim(), pass);
      await syncUserProfile(res.user);
      return res.user;
    } finally {
      setLoading(false);
    }
  };

  const signupWithEmail = async (email: string, pass: string, name: string) => {
    setLoading(true);
    try {
      const res = await createUserWithEmailAndPassword(auth, email.trim(), pass);
      if (name.trim()) {
        await updateProfile(res.user, { displayName: name.trim() });
      }
      await syncUserProfile(res.user);
      return res.user;
    } finally {
      setLoading(false);
    }
  };



  // Skip Login / Guest Mode for ALL
  const loginAsGuest = async (role: 'merchant' | 'professional' | 'user' = 'user') => {
    setLoading(true);
    const guestCreds = {
      merchant: {
        uid: 'guest_merchant_' + Date.now(),
        email: 'guest.merchant@kurnoolone.com',
        displayName: 'Guest Merchant',
        role: 'merchant' as const,
      },
      professional: {
        uid: 'guest_pro_' + Date.now(),
        email: 'guest.pro@kurnoolone.com',
        displayName: 'Guest Professional',
        role: 'professional' as const,
      },
      user: {
        uid: 'guest_citizen_' + Date.now(),
        email: 'guest@kurnoolone.com',
        displayName: 'Guest Resident',
        role: 'user' as const,
      },
    };

    const target = guestCreds[role];
    const mockUser = createMockUser({
      ...target,
      password: '',
    });

    try {
      localStorage.setItem('kurnool_mock_user', JSON.stringify(target));
    } catch { }

    setUser(mockUser);
    setProfile({
      uid: target.uid,
      email: target.email,
      displayName: target.displayName,
      photoURL: null,
      role: target.role,
    });
    setLoading(false);
    return mockUser;
  };

  const loginWithPhone = async (phone: string, role: 'merchant' | 'professional' | 'user', name?: string) => {
    setLoading(true);
    const cleanPhone = phone.replace(/[^\d+]/g, '');
    const digits = cleanPhone.replace(/\D/g, '');
    const phoneEmail = `phone_${digits}@kurnoolone.com`;
    const phonePass = `KurnoolOne@${digits.slice(-4) || '1234'}`;
    const displayName = name?.trim() || (role === 'merchant' ? 'Kurnool Merchant' : role === 'professional' ? 'Kurnool Professional' : 'Kurnool Citizen');

    try {
      let firebaseUser: User | null = null;
      try {
        const res = await signInWithEmailAndPassword(auth, phoneEmail, phonePass);
        firebaseUser = res.user;
      } catch (authErr: any) {
        if (
          authErr.code === 'auth/user-not-found' ||
          authErr.code === 'auth/invalid-credential' ||
          authErr.code === 'auth/wrong-password'
        ) {
          const createRes = await createUserWithEmailAndPassword(auth, phoneEmail, phonePass);
          await updateProfile(createRes.user, { displayName });
          firebaseUser = createRes.user;
        } else {
          throw authErr;
        }
      }

      if (firebaseUser) {
        await syncUserProfile(firebaseUser, role);
        return firebaseUser;
      }
      throw new Error('Null user');
    } catch {
      const mockCred = {
        uid: 'user_' + digits,
        email: phoneEmail,
        displayName,
        role,
      };
      const mockUser = createMockUser(mockCred);
      try {
        localStorage.setItem('kurnool_mock_user', JSON.stringify(mockCred));
      } catch { }
      setUser(mockUser);
      setProfile({
        uid: mockCred.uid,
        email: phoneEmail,
        displayName,
        photoURL: null,
        role,
      });
      return mockUser;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      localStorage.removeItem('kurnool_mock_user');
      localStorage.removeItem('kurnool_admin_session');
    } catch { }
    try {
      await signOut(auth);
    } catch { }
    setUser(null);
    setProfile(null);
    setHasBusiness(false);
    setHasProfessional(false);
    setHasBloodDonor(false);
    setIsAdmin(false);
    setMyBusinessId(null);
    setMyProfessionalId(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        hasBusiness,
        hasProfessional,
        hasBloodDonor,
        isAdmin,
        myBusinessId,
        myProfessionalId,
        loginWithGoogle,
        loginWithEmail,
        signupWithEmail,
        loginAsGuest,
        loginWithPhone,
        logout,
        refreshUserRoles,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
