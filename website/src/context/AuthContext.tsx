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
import { doc, getDoc, setDoc, serverTimestamp, collection, query, where, getDocs, limit, arrayUnion } from 'firebase/firestore';
import { auth, googleProvider, db } from '@/config/firebase';

export interface UserProfileData {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  role: 'user' | 'merchant' | 'professional' | 'admin' | 'super_admin';
  hasBusiness?: boolean;
  hasProfessional?: boolean;
  myBusinessId?: string | null;
  myProfessionalId?: string | null;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfileData | null;
  loading: boolean;
  hasBusiness: boolean;
  hasProfessional: boolean;
  isAdmin: boolean;
  myBusinessId: string | null;
  myProfessionalId: string | null;
  loginWithGoogle: () => Promise<User>;
  loginWithEmail: (email: string, pass: string) => Promise<User>;
  signupWithEmail: (email: string, pass: string, name: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUserRoles: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

const ADMIN_EMAILS = [
  'pearsrobert174@gmail.com',
  'kurnoolone1@gmail.com',
  'ananthashayana592@gmail.com',
  'chiyan150304@gmail.com',
  'admin@kurnoolone.com',
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  // Auto-detected role states
  const [hasBusiness, setHasBusiness] = useState(false);
  const [hasProfessional, setHasProfessional] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [myBusinessId, setMyBusinessId] = useState<string | null>(null);
  const [myProfessionalId, setMyProfessionalId] = useState<string | null>(null);

  // Check user's businesses, professional profile, and admin role (without overwriting Firestore role)
  const detectUserRoles = async (
    uid: string,
    userEmail?: string | null,
    firestoreRole?: string | null
  ) => {
    try {
      const [bizSnap, proSnap] = await Promise.all([
        getDocs(query(collection(db, 'businesses'), where('ownerUid', '==', uid), limit(1))).catch(() => null),
        getDocs(query(collection(db, 'professionals'), where('userId', '==', uid), limit(1))).catch(() => null),
      ]);

      const foundBiz = bizSnap && !bizSnap.empty ? bizSnap.docs[0] : null;
      const foundPro = proSnap && !proSnap.empty ? proSnap.docs[0] : null;

      setHasBusiness(!!foundBiz);
      setMyBusinessId(foundBiz ? foundBiz.id : null);

      setHasProfessional(!!foundPro);
      setMyProfessionalId(foundPro ? foundPro.id : null);

      const allowlisted = Boolean(userEmail && ADMIN_EMAILS.includes(userEmail.toLowerCase()));
      const roleAdmin = firestoreRole === 'admin' || firestoreRole === 'super_admin';
      setIsAdmin(allowlisted || roleAdmin);
    } catch (err) {
      console.warn('Role auto-detection fallback:', err);
    }
  };

  const refreshUserRoles = async () => {
    if (user?.uid) {
      await detectUserRoles(user.uid, user.email, profile?.role);
    }
  };

  // Sync user profile to Firestore
  const syncUserProfile = async (firebaseUser: User, roleFallback: 'user' | 'merchant' | 'professional' = 'user') => {
    let resolvedRole: UserProfileData['role'] = roleFallback;
    try {
      const userRef = doc(db, 'users', firebaseUser.uid);
      const snap = await getDoc(userRef);

      const nowIso = new Date().toISOString();
      if (!snap.exists()) {
        const resolvedName = firebaseUser.displayName || 'Kurnool User';
        const newProfile: UserProfileData = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: resolvedName,
          photoURL: firebaseUser.photoURL || null,
          role: roleFallback,
        };
        await setDoc(userRef, {
          ...newProfile,
          name: resolvedName,
          signupPlatform: 'web',
          lastPlatform: 'web',
          platforms: ['web'],
          lastActiveAt: nowIso,
          createdAt: serverTimestamp(),
        });
        setProfile(newProfile);
      } else {
        const data = snap.data();
        resolvedRole = (data.role as UserProfileData['role']) || roleFallback;
        const resolvedName = data.displayName || data.name || firebaseUser.displayName || 'Kurnool User';
        const existingProfile: UserProfileData = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: resolvedName,
          photoURL: data.photoURL || firebaseUser.photoURL || null,
          role: resolvedRole,
        };
        setProfile(existingProfile);
      }
    } catch {
      setProfile({
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName || 'Kurnool User',
        photoURL: firebaseUser.photoURL || null,
        role: roleFallback,
      });
    }

    await detectUserRoles(firebaseUser.uid, firebaseUser.email, resolvedRole);
  };

  useEffect(() => {
    // Clean up any legacy mock session key
    try {
      localStorage.removeItem('kurnool_mock_user');
    } catch {
      // ignore
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await syncUserProfile(currentUser);
      } else {
        setProfile(null);
        setHasBusiness(false);
        setHasProfessional(false);
        setIsAdmin(false);
        setMyBusinessId(null);
        setMyProfessionalId(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
        isAdmin,
        myBusinessId,
        myProfessionalId,
        loginWithGoogle,
        loginWithEmail,
        signupWithEmail,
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
